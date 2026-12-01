import { openDB } from '../../../shared/infrastructure/indexeddb/database'
import { createInventoryMovement } from '../../../domain/inventory/inventoryMovement'
import {
  MOVEMENT_TYPES,
  calcularCambioStockVenta,
} from '../../../domain/inventory/stockPolicy'

export async function getProducts() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('products', 'readonly')
    const request = tx.objectStore('products').getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function getRecentMovements(limit = 200) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('stock_movements', 'readonly')
    const request = tx.objectStore('stock_movements').getAll()
    request.onsuccess = () => {
      const movements = request.result || []
      movements.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      resolve(limit == null ? movements : movements.slice(0, Math.max(0, limit)))
    }
    request.onerror = () => reject(request.error)
  })
}

export async function getMovementsByProduct(productId, { limit } = {}) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('stock_movements', 'readonly')
    const request = tx.objectStore('stock_movements').openCursor()
    const movements = []

    request.onsuccess = (event) => {
      const cursor = event.target.result
      if (!cursor) {
        movements.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        resolve(limit ? movements.slice(0, Math.max(0, limit)) : movements)
        return
      }
      if (cursor.value.productId === productId) movements.push(cursor.value)
      cursor.continue()
    }
    request.onerror = () => reject(request.error)
  })
}

export async function setStockMinimum(productId, stockMin) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('products', 'readwrite')
    const store = tx.objectStore('products')
    let updated = null
    let settled = false

    const fail = (error) => {
      if (settled) return
      settled = true
      reject(error)
    }

    const getRequest = store.get(productId)
    getRequest.onsuccess = () => {
      const product = getRequest.result
      if (!product) {
        fail(new Error(`Producto ${productId} no encontrado`))
        return
      }

      updated = { ...product, stockMin }
      const putRequest = store.put(updated)
      putRequest.onerror = () => fail(putRequest.error)
    }
    getRequest.onerror = () => fail(getRequest.error)

    tx.oncomplete = () => {
      if (settled) return
      if (!updated) {
        fail(new Error('No se pudo actualizar el stock mínimo'))
        return
      }
      settled = true
      resolve(updated)
    }
    tx.onerror = () => fail(tx.error)
    tx.onabort = () => fail(tx.error)
  })
}

export async function registerMovement(command) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['products', 'stock_movements'], 'readwrite')
    const productsStore = tx.objectStore('products')
    const movementsStore = tx.objectStore('stock_movements')
    let result = null
    let settled = false

    const fail = (error) => {
      if (settled) return
      settled = true
      reject(error)
    }

    const getReq = productsStore.get(command.productId)
    getReq.onsuccess = () => {
      const product = getReq.result
      if (!product) {
        fail(new Error(`Producto ${command.productId} no encontrado`))
        return
      }

      const movementData = createInventoryMovement({
        ...command,
        product,
        timestamp: new Date().toISOString(),
      })
      const putReq = productsStore.put(movementData.product)
      putReq.onsuccess = () => {
        const addReq = movementsStore.add(movementData.movement)
        addReq.onsuccess = () => {
          result = {
            product: movementData.product,
            movement: { ...movementData.movement, id: addReq.result },
          }
        }
      }
    }

    tx.oncomplete = () => {
      if (settled) return
      if (!result) {
        fail(new Error('No se pudo completar el movimiento de inventario'))
        return
      }
      settled = true
      resolve(result)
    }
    tx.onerror = () => fail(tx.error)
    tx.onabort = () => fail(tx.error)
  })
}

export async function deductStockForSale(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { descontados: [], faltantes: [], alertas: [] }
  }

  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['products', 'stock_movements'], 'readwrite')
    const productsStore = tx.objectStore('products')
    const movementsStore = tx.objectStore('stock_movements')
    const descontados = []
    const faltantes = []
    const alertas = []
    let settled = false

    const fail = (error) => {
      if (settled) return
      settled = true
      reject(error)
    }

    for (const item of items) {
      const getRequest = productsStore.get(item.id)
      getRequest.onsuccess = () => {
        const product = getRequest.result
        if (!product) {
          faltantes.push({ ...item, motivo: 'producto_no_existe' })
          return
        }

        const change = calcularCambioStockVenta(product, item)
        if (change.alerta) alertas.push(change.alerta)
        const putRequest = productsStore.put({ ...product, stock: change.stockNuevo })
        putRequest.onsuccess = () => {
          const movement = {
            productId: item.id,
            tipo: MOVEMENT_TYPES.VENTA,
            cantidad: change.aplicar,
            stockAnterior: change.stockActual,
            stockNuevo: change.stockNuevo,
            motivo: 'Venta',
            ref: null,
            timestamp: new Date().toISOString(),
          }
          const addRequest = movementsStore.add(movement)
          addRequest.onsuccess = () => {
            descontados.push({
              ...item,
              stockAnterior: change.stockActual,
              stockNuevo: change.stockNuevo,
            })
            if (change.faltante > 0) {
              faltantes.push({ ...item, faltante: change.faltante })
            }
          }
          addRequest.onerror = () => fail(addRequest.error)
        }
        putRequest.onerror = () => fail(putRequest.error)
      }
      getRequest.onerror = () => fail(getRequest.error)
    }

    tx.oncomplete = () => {
      if (settled) return
      settled = true
      resolve({ descontados, faltantes, alertas })
    }
    tx.onerror = () => fail(tx.error)
    tx.onabort = () => fail(tx.error)
  })
}

export function createIndexedDbInventoryRepository() {
  return {
    getProducts,
    getRecentMovements,
    getMovementsByProduct,
    setStockMinimum,
    registerMovement,
    deductStockForSale,
  }
}
