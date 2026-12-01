import { openDB } from '../../../../../shared/infrastructure/indexeddb/database'
import { BUSINESS_STORES } from '../../../domain/backupSchema'

const REGISTRY_STORE = 'backup_registry'

function readStoreAll(db, storeName) {
  if (!db.objectStoreNames.contains(storeName)) return Promise.resolve([])
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll()
    request.onsuccess = () => resolve(request.result || [])
    request.onerror = () => reject(request.error)
  })
}

export async function addBackupRecord(record) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(REGISTRY_STORE, 'readwrite')
    tx.objectStore(REGISTRY_STORE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function getBackupRecords() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const request = db.transaction(REGISTRY_STORE, 'readonly').objectStore(REGISTRY_STORE).getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function deleteBackupRecord(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(REGISTRY_STORE, 'readwrite')
    tx.objectStore(REGISTRY_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export function createIndexedDbBackupRepository({ sanitizeSystemLogEntry }) {
  if (typeof sanitizeSystemLogEntry !== 'function') {
    throw new Error('El repositorio de Backup requiere el saneamiento inyectado de Logs')
  }

  return {
    async readBusinessData() {
      const db = await openDB()
      const data = {}
      for (const store of BUSINESS_STORES) {
        const records = await readStoreAll(db, store)
        data[store] = store === 'logs'
          ? records.map((record) => sanitizeSystemLogEntry(record).entry)
          : records
      }
      return data
    },
    readStoreAll(storeName) {
      return openDB().then((db) => readStoreAll(db, storeName))
    },
    replaceBusinessData(data) {
      return openDB().then((db) => {
        const stores = BUSINESS_STORES.filter((name) => db.objectStoreNames.contains(name))
        if (stores.length === 0) throw new Error('No hay stores disponibles para restaurar el backup')

        return new Promise((resolve, reject) => {
          const tx = db.transaction(stores, 'readwrite')
          let settled = false
          tx.oncomplete = () => {
            if (settled) return
            settled = true
            resolve()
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

          for (const storeName of stores) {
            const store = tx.objectStore(storeName)
            store.clear()
            const records = data.indexedDB?.[storeName] || []
            for (const record of records) {
              store.put(storeName === 'logs'
                ? sanitizeSystemLogEntry(record).entry
                : record)
            }
          }
        })
      })
    },
    addRecord: addBackupRecord,
    getRecords: getBackupRecords,
    deleteRecord: deleteBackupRecord,
  }
}
