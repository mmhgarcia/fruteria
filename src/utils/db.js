import { DB_VERSION, openDB } from '../shared/infrastructure/indexeddb/database'

export { DB_VERSION, openDB }

const SALES_STORE_NAME = 'sales'
const BACKUP_REGISTRY_STORE_NAME = 'backup_registry'

export async function addSale(sale) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SALES_STORE_NAME, 'readwrite')
    const store = tx.objectStore(SALES_STORE_NAME)
    const request = store.add(sale)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function getSales() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SALES_STORE_NAME, 'readonly')
    const store = tx.objectStore(SALES_STORE_NAME)
    const request = store.getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function getSalesByDateRange(start, end) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SALES_STORE_NAME, 'readonly')
    const store = tx.objectStore(SALES_STORE_NAME)
    const request = store.openCursor()
    const sales = []

    request.onsuccess = (event) => {
      const cursor = event.target.result
      if (!cursor) {
        resolve(sales)
        return
      }
      const sale = cursor.value
      const saleDate = new Date(sale.date)
      if (saleDate >= start && saleDate <= end) {
        sales.push(sale)
      }
      cursor.continue()
    }

    request.onerror = () => reject(request.error)
  })
}

export async function deleteSale(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SALES_STORE_NAME, 'readwrite')
    const store = tx.objectStore(SALES_STORE_NAME)
    const request = store.delete(id)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

// ── Registro de respaldos (backup_registry) ──

export async function addBackupRecord(record) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BACKUP_REGISTRY_STORE_NAME, 'readwrite')
    const store = tx.objectStore(BACKUP_REGISTRY_STORE_NAME)
    store.put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function getBackupRecords() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BACKUP_REGISTRY_STORE_NAME, 'readonly')
    const store = tx.objectStore(BACKUP_REGISTRY_STORE_NAME)
    const request = store.getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function deleteBackupRecord(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BACKUP_REGISTRY_STORE_NAME, 'readwrite')
    const store = tx.objectStore(BACKUP_REGISTRY_STORE_NAME)
    store.delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}
