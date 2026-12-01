// filepath: src/utils/inventory.js
// Fachadas de compatibilidad para consumidores heredados de inventario.
import { MOVEMENT_TYPES } from '../domain/inventory/stockPolicy.js'
import { registrarVentaAtomica as persistSaleAtomically } from '../adapters/persistence/indexeddb/indexedDbSalesRepository.js'
import {
  VALUATION_METHODS,
  VALUATION_LABELS,
  calcularCostoEntrada,
} from '../domain/inventory/inventoryMovement.js'
import { addLog, LOG_TYPES } from './logService.js'
import {
  deductStockForSale as deductStockForSaleUseCase,
  getInventoryValuation as getInventoryValuationUseCase,
  getInventoryValuationMethod as getInventoryValuationMethodUseCase,
  getProductInventoryMovements as getProductInventoryMovementsUseCase,
  getRecentInventoryMovements as getRecentInventoryMovementsUseCase,
  registerInventoryMovement as registerInventoryMovementUseCase,
  setInventoryMinimumStock as setInventoryMinimumStockUseCase,
} from '../app/compositionRoot.js'

export {
  MOVEMENT_TYPES,
  VALUATION_METHODS,
  VALUATION_LABELS,
  calcularCostoEntrada,
}
export const getValuationMethod = getInventoryValuationMethodUseCase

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
 * a través del caso de uso y el adaptador de persistencia.
 *
 * @param {object} params
 * @param {number} params.productId
 * @param {'entrada'|'merma'|'ajuste'|'venta'} params.tipo
 * @param {number} params.cantidad
 * @param {string} [params.motivo]
 * @param {number|null} [params.costoUnitario]  Solo en 'entrada'. Si se envía,
 *        recalcula el costoPromedio según el método configurado.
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
 * Compatibilidad con la antigua operación independiente de descuento.
 * El flujo normal de venta debe usar confirmSale para mantener atomicidad
 * entre venta, stock y movimiento.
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
  const result = await deductStockForSaleUseCase(items)
  for (const item of result.faltantes) {
    if (item.faltante > 0) {
      addLog(LOG_TYPES.WARNING, 'Stock insuficiente al cobrar', {
        productId: item.id,
        productName: item.name,
        solicitado: item.qty,
        disponible: Number(item.qty) - item.faltante,
        faltante: item.faltante,
      }).catch((error) => console.error('Error al registrar alerta de stock insuficiente:', error))
    }
  }
  return result
}

/**
 * Devuelve el historial de movimientos de un producto, más reciente primero.
 */
export async function getMovimientosByProduct(productId, { limit } = {}) {
  return getProductInventoryMovementsUseCase(productId, { limit })
}

/**
 * Devuelve los últimos N movimientos globales (de cualquier producto).
 */
export async function getMovimientosRecientes(limit = 200) {
  return getRecentInventoryMovementsUseCase(limit)
}

/**
 * Actualiza solo los metadatos de stock mínimo de un producto, sin generar
 * movimiento (es solo configuración).
 */
export async function setStockMinimo(productId, stockMin) {
  return setInventoryMinimumStockUseCase(productId, stockMin)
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
  return getInventoryValuationUseCase({ products, ramoId })
}
