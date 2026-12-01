import { openDB } from '../../../shared/infrastructure/indexeddb/database'
import { sanitizeSystemLogEntry } from '../../../domain/security/systemLog'

const LOG_STORE = 'logs'

export async function addSystemLogEntry(entry) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOG_STORE, 'readwrite')
    const request = tx.objectStore(LOG_STORE).add(entry)
    let id
    request.onsuccess = () => { id = request.result }
    tx.oncomplete = () => resolve(id)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function getAllSystemLogEntries() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOG_STORE, 'readwrite')
    const store = tx.objectStore(LOG_STORE)
    const request = store.getAll()
    let logs
    request.onsuccess = () => {
      logs = request.result.map((log) => {
        const { entry, changed } = sanitizeSystemLogEntry(log)
        if (changed) store.put(entry)
        return entry
      })
    }
    request.onerror = () => reject(request.error)
    tx.oncomplete = () => resolve(logs || [])
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function clearSystemLogEntries() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOG_STORE, 'readwrite')
    tx.objectStore(LOG_STORE).clear()
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export function createIndexedDbSystemLogRepository() {
  return {
    add: addSystemLogEntry,
    getAll: getAllSystemLogEntries,
    clear: clearSystemLogEntries,
  }
}
