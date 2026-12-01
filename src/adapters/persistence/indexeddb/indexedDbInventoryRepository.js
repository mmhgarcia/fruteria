import { openDB } from '../../../utils/db'
import { createInventoryMovement } from '../../../domain/inventory/inventoryMovement'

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
      resolve(limit ? movements.slice(0, limit) : movements)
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

export function createIndexedDbInventoryRepository() {
  return {
    getProducts,
    getRecentMovements,
    setStockMinimum,
    registerMovement,
  }
}
