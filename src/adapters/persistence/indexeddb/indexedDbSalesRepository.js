import { openDB } from '../../../shared/infrastructure/indexeddb/database'
import {
  MOVEMENT_TYPES,
  calcularCambioStockVenta,
} from '../../../domain/inventory/stockPolicy'

export async function registrarVentaAtomica({ sale, items }) {
  if (!sale) throw new Error('registrarVentaAtomica: sale requerida')
  if (!Array.isArray(items)) throw new Error('registrarVentaAtomica: items debe ser array')

  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['sales', 'products', 'stock_movements'], 'readwrite')
    const salesStore = tx.objectStore('sales')
    const productsStore = tx.objectStore('products')
    const movementsStore = tx.objectStore('stock_movements')
    const descontados = []
    const faltantes = []
    const alertas = []
    let saleId = null
    let settled = false

    const saleReq = salesStore.add(sale)
    saleReq.onsuccess = () => { saleId = saleReq.result }
    saleReq.onerror = () => reject(saleReq.error)

    items.forEach((item) => {
      const getReq = productsStore.get(item.id)
      getReq.onsuccess = () => {
        const product = getReq.result
        if (!product) {
          faltantes.push({ ...item, motivo: 'producto_no_existe' })
          return
        }

        const change = calcularCambioStockVenta(product, item)
        if (change.alerta) alertas.push(change.alerta)

        const updated = { ...product, stock: change.stockNuevo }
        const putReq = productsStore.put(updated)
        putReq.onsuccess = () => {
          const movement = {
            productId: item.id,
            tipo: MOVEMENT_TYPES.VENTA,
            cantidad: change.aplicar,
            stockAnterior: change.stockActual,
            stockNuevo: change.stockNuevo,
            motivo: 'Venta',
            ref: { saleId },
            timestamp: new Date().toISOString(),
          }
          const addReq = movementsStore.add(movement)
          addReq.onsuccess = () => {
            descontados.push({
              ...item,
              stockAnterior: change.stockActual,
              stockNuevo: change.stockNuevo,
            })
            if (change.faltante > 0) {
              faltantes.push({ ...item, faltante: change.faltante })
            }
          }
          addReq.onerror = () => reject(addReq.error)
        }
        putReq.onerror = () => reject(putReq.error)
      }
      getReq.onerror = () => reject(getReq.error)
    })

    tx.oncomplete = () => {
      if (settled) return
      settled = true
      resolve({ saleId, descontados, faltantes, alertas })
    }
    tx.onerror = () => {
      if (settled) return
      settled = true
      reject(tx.error)
    }
    tx.onabort = () => {
      if (settled) return
      settled = true
      reject(tx.error)
    }
  })
}

export async function getSalesByDateRange(start, end) {
  if (!(start instanceof Date) || !Number.isFinite(start.getTime())) {
    throw new Error('Fecha inicial inválida')
  }
  if (!(end instanceof Date) || !Number.isFinite(end.getTime())) {
    throw new Error('Fecha final inválida')
  }
  if (start > end) throw new Error('La fecha inicial debe ser anterior a la fecha final')

  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('sales', 'readonly')
    const request = tx.objectStore('sales').openCursor()
    const sales = []

    request.onsuccess = (event) => {
      const cursor = event.target.result
      if (!cursor) {
        resolve(sales)
        return
      }

      const saleDate = new Date(cursor.value.date)
      if (saleDate >= start && saleDate <= end) sales.push(cursor.value)
      cursor.continue()
    }
    request.onerror = () => reject(request.error)
  })
}

export function createIndexedDbSalesRepository() {
  return {
    confirmSale({ sale, items }) {
      return registrarVentaAtomica({ sale, items })
    },
    getByDateRange(start, end) {
      return getSalesByDateRange(start, end)
    },
  }
}
