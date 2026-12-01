// filepath: src/utils/inventory.js
// Lógica de inventario: movimientos de stock, registro y consulta de historial.
// Convenciones:
//  - Los productos guardan `stock` (number|null), `stockMin` (number|null) y
//    `costoPromedio` (number|null). Los null representan "sin definir" para
//    productos legados (backfill al migrar a v7).
//  - Cada cambio de stock genera un movimiento en `stock_movements` con la
//    misma transacción IndexedDB que actualiza `products`, garantizando
//    atomicidad.

import { addLog, LOG_TYPES } from './logService.js'
import { clasificarStock } from './stockAlerts.js'
import { openDB } from './db.js'
import { MOVEMENT_TYPES } from '../domain/inventory/stockPolicy.js'
import { registrarVentaAtomica as persistSaleAtomically } from '../adapters/persistence/indexeddb/indexedDbSalesRepository.js'
import {
  VALUATION_METHODS,
  VALUATION_LABELS,
  calcularCostoEntrada,
} from '../domain/inventory/inventoryMovement.js'
import { calculateInventoryValuation } from '../domain/inventory/inventoryValuation.js'
import { getStoredValuationMethod } from '../adapters/storage/localStorage/inventorySettingsRepository.js'
import { registerInventoryMovement as registerInventoryMovementUseCase } from '../app/compositionRoot.js'

export {
  MOVEMENT_TYPES,
  VALUATION_METHODS,
  VALUATION_LABELS,
  calcularCostoEntrada,
}
export const getValuationMethod = getStoredValuationMethod

const PRODUCTS_STORE = 'products'
const MOVEMENTS_STORE = 'stock_movements'

/**
 * Tipos de movimiento de stock.
 *  - 'entrada': compra al mayorista, suma al stock.
 *  - 'merma':   producto dañado/vencido, descuenta stock.
 *  - 'ajuste':  corrección manual por conteo físico, suma o resta.
 *  - 'venta':   descuento automático al confirmar una venta.
 */
/**
 * Registra una venta y descuenta stock de los items en UNA transacción atómica.
 *
 * Atomicidad: si CUALQUIER escritura falla (venta, stock, movimiento), la
 * transacción entera se revierte y NADA queda persistido. El carrito queda
 * intacto y el llamador puede reintentar.
 *
 * - Inserta la venta en `sales`
 * - Por cada item: lee el producto, calcula el descuento, actualiza `products`
 *   y registra un movimiento en `stock_movements`
 * - Detecta cruce de umbral (`agotado`/`pedir`/`reponer`) para emitir alertas
 * - Si un producto no existe o el stock es insuficiente, descuenta hasta 0 y
 *   lo marca como faltante (no falla la tx)
 *
 * @param {object} params
 * @param {object} params.sale          Objeto venta (sin id, se genera auto).
 * @param {Array<{id:number, name?:string, qty:number}>} params.items
 * @returns {Promise<{saleId:number, descontados:Array, faltantes:Array, alertas:Array}>}
 */
export function registrarVentaAtomica(params) {
  return persistSaleAtomically(params)
}

/**
 * Aplica un movimiento de stock: actualiza el producto y registra el historial
 * en una sola transacción.
 *
 * @param {object} params
 * @param {number} params.productId
 * @param {'entrada'|'merma'|'ajuste'|'venta'} params.tipo
 * @param {number} params.cantidad
 * @param {string} [params.motivo]
 * @param {number|null} [params.costoUnitario]  Solo en 'entrada'. Si se envía,
 *        recalcula el costoPromedio ponderado por stock actual.
 * @param {object} [params.ref]  Referencia externa opcional (ej. { saleId }).
 * @returns {Promise<{ movement: object, product: object }>}
 */
export function registrarMovimiento(params) {
  const { costoUnitario, cantidad, ...movementParams } = params
  const costoTotal = costoUnitario == null
    ? null
    : Number(costoUnitario) * Number(cantidad)
  return registerInventoryMovementUseCase({
    ...movementParams,
    cantidad,
    costoTotal,
  })
}

/**
 * Aplica el descuento de stock de un carrito completo. Se usa al confirmar
 * una venta. NO registra el movimiento dentro de la transacción de la venta
 * (esa la maneja App.jsx) pero sí descuenta atómicamente.
 *
 * Si un item intenta vender más del stock disponible, descuenta hasta 0 y
 * registra un log WARNING con la diferencia.
 *
 * @param {Array<{id:number, qty:number, name?:string}>} items
 * @returns {Promise<{ descontados: Array, faltantes: Array, alertas: Array }>}
 *
 * `alertas` contiene los productos que, a causa de esta venta, cruzaron a
 * estatus 'agotado' o 'pedir' (antes estaban en 'ok'). Se usa para notificar
 * al cajero que hay productos por reponer.
 */
export async function descontarStockVenta(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { descontados: [], faltantes: [], alertas: [] }
  }
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction([PRODUCTS_STORE, MOVEMENTS_STORE], 'readwrite')
    const productsStore = tx.objectStore(PRODUCTS_STORE)
    const movementsStore = tx.objectStore(MOVEMENTS_STORE)

    const descontados = []
    const faltantes = []
    const alertas = []
    let pending = items.length

    items.forEach((item) => {
      const getReq = productsStore.get(item.id)
      getReq.onsuccess = () => {
        const product = getReq.result
        if (!product) {
          faltantes.push({ ...item, motivo: 'producto_no_existe' })
          if (--pending === 0) finish()
          return
        }
        const stockActual = typeof product.stock === 'number' ? product.stock : 0
        const solicitado = Number(item.qty) || 0
        const aplicar = Math.min(solicitado, stockActual)
        const faltante = solicitado - aplicar
        const stockNuevo = Math.max(0, stockActual - aplicar)

        // Detectar cruce de umbral: si tras descontar el producto pasó a
        // 'agotado' o 'pedir' y antes no lo estaba, se agrega a las alertas.
        const stockMin = product.stockMin ?? 0
        const puntoPedido = product.puntoPedido ?? 0
        const estadoPrevio = clasificarStock({ stock: stockActual, stockMin, puntoPedido })
        const estadoNuevo = clasificarStock({ stock: stockNuevo, stockMin, puntoPedido })
        if (['agotado', 'pedir', 'reponer'].includes(estadoNuevo) && estadoNuevo !== estadoPrevio) {
          alertas.push({
            id: item.id,
            name: item.name,
            icon: product.icon || '',
            um: product.um || '',
            stockAnterior: stockActual,
            stockNuevo,
            stockMin,
            estado: estadoNuevo,
          })
        }

        const updated = { ...product, stock: stockNuevo }
        const putReq = productsStore.put(updated)
        putReq.onsuccess = () => {
          const movement = {
            productId: item.id,
            tipo: MOVEMENT_TYPES.VENTA,
            cantidad: aplicar,
            stockAnterior: stockActual,
            stockNuevo,
            motivo: 'Venta',
            ref: null,
            timestamp: new Date().toISOString(),
          }
          const addReq = movementsStore.add(movement)
          addReq.onsuccess = () => {
            descontados.push({ ...item, stockAnterior: stockActual, stockNuevo })
            if (faltante > 0) {
              faltantes.push({ ...item, faltante })
              addLog(LOG_TYPES.WARNING, 'Stock insuficiente al cobrar', {
                productId: item.id,
                productName: item.name,
                solicitado,
                disponible: stockActual,
                faltante,
              }).catch(() => {})
            }
            if (--pending === 0) finish()
          }
          addReq.onerror = () => reject(addReq.error)
        }
        putReq.onerror = () => reject(putReq.error)
      }
      getReq.onerror = () => reject(getReq.error)
    })

    function finish() {
      resolve({ descontados, faltantes, alertas })
    }
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

/**
 * Devuelve el historial de movimientos de un producto, más reciente primero.
 */
export async function getMovimientosByProduct(productId, { limit } = {}) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MOVEMENTS_STORE, 'readonly')
    const store = tx.objectStore(MOVEMENTS_STORE)
    const req = store.openCursor()
    const results = []
    req.onsuccess = (event) => {
      const cursor = event.target.result
      if (!cursor) {
        results.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        resolve(limit ? results.slice(0, limit) : results)
        return
      }
      const m = cursor.value
      if (m.productId === productId) results.push(m)
      cursor.continue()
    }
    req.onerror = () => reject(req.error)
  })
}

/**
 * Devuelve los últimos N movimientos globales (de cualquier producto).
 */
export async function getMovimientosRecientes(limit = 200) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MOVEMENTS_STORE, 'readonly')
    const store = tx.objectStore(MOVEMENTS_STORE)
    const req = store.getAll()
    req.onsuccess = () => {
      const all = req.result || []
      all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      resolve(all.slice(0, limit))
    }
    req.onerror = () => reject(req.error)
  })
}

/**
 * Actualiza solo los metadatos de stock mínimo de un producto, sin generar
 * movimiento (es solo configuración).
 */
export async function setStockMinimo(productId, stockMin) {
  if (stockMin != null && (typeof stockMin !== 'number' || stockMin < 0)) {
    throw new Error('stockMin debe ser un número >= 0 o null')
  }
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PRODUCTS_STORE, 'readwrite')
    const store = tx.objectStore(PRODUCTS_STORE)
    const getReq = store.get(productId)
    getReq.onsuccess = () => {
      const product = getReq.result
      if (!product) {
        reject(new Error(`Producto ${productId} no encontrado`))
        return
      }
      const updated = { ...product, stockMin }
      const putReq = store.put(updated)
      putReq.onsuccess = () => resolve(updated)
      putReq.onerror = () => reject(putReq.error)
    }
    getReq.onerror = () => reject(getReq.error)
  })
}

/**
 * Construye el reporte de inventario valorizado a partir de la lista de productos.
 * Usa el método de valoración activo y agrupa por categoría (`product.group`).
 *
 * Solo incluye productos con `stock > 0`. Los productos sin `costoPromedio`
 * registrado se incluyen con costo 0 y se cuentan en `sinCostoCount`.
 *
 * @param {Array} products Lista cruda de productos (de getProducts()).
 * @param {string} [ramoId] Si se indica, filtra a ese ramo.
 * @returns {{
 *   method: string,
 *   methodLabel: string,
 *   generatedAt: string,
 *   categories: Array<{ name: string, items: Array, subtotal: number }>,
 *   totalGeneral: number,
 *   sinCostoCount: number,
 *   totalProductos: number,
 *   totalItems: number,
 * }}
 */
export function getInventoryValuation(products, ramoId) {
  const method = getValuationMethod()
  return calculateInventoryValuation({
    products,
    ramoId,
    method,
    generatedAt: new Date().toISOString(),
  })
}
