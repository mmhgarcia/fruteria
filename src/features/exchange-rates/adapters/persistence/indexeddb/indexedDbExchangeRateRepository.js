import { openDB } from '../../../../../shared/infrastructure/indexeddb/database'

const STORE = 'historico_tasas'

export async function getAllExchangeRates() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const request = tx.objectStore(STORE).getAll()
    request.onsuccess = () => resolve((request.result || []).sort((a, b) => b.id - a.id))
    request.onerror = () => reject(request.error)
  })
}

export async function addExchangeRate(rate) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const request = tx.objectStore(STORE).add(rate)
    let id
    request.onsuccess = () => { id = request.result }
    tx.oncomplete = () => resolve(id)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function updateExchangeRate(id, rate) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const request = tx.objectStore(STORE).put({ id, ...rate })
    request.onsuccess = () => {}
    tx.oncomplete = () => resolve(id)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function deleteExchangeRate(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export function createIndexedDbExchangeRateRepository() {
  return {
    getAll: getAllExchangeRates,
    add: addExchangeRate,
    update: updateExchangeRate,
    delete: deleteExchangeRate,
  }
}
