const DB_NAME = 'fruteria-db'
export const DB_VERSION = 8
const STORE_NAME = 'products'
const TASA_STORE_NAME = 'historico_tasas'
const SALES_STORE_NAME = 'sales'
const RAMOS_STORE_NAME = 'ramos'
const LOG_STORE_NAME = 'logs'
const STOCK_MOVEMENTS_STORE_NAME = 'stock_movements'
const BACKUP_REGISTRY_STORE_NAME = 'backup_registry'

const REQUIRED_STORES = [
  STORE_NAME,
  'categories',
  TASA_STORE_NAME,
  SALES_STORE_NAME,
  RAMOS_STORE_NAME,
  LOG_STORE_NAME,
  STOCK_MOVEMENTS_STORE_NAME,
  BACKUP_REGISTRY_STORE_NAME,
]

function createMissingStores(db) {
  if (!db.objectStoreNames.contains(STORE_NAME)) {
    db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true })
  }
  if (!db.objectStoreNames.contains('categories')) {
    db.createObjectStore('categories', { keyPath: 'id' })
  }
  if (!db.objectStoreNames.contains(TASA_STORE_NAME)) {
    db.createObjectStore(TASA_STORE_NAME, { keyPath: 'id', autoIncrement: true })
  }
  if (!db.objectStoreNames.contains(SALES_STORE_NAME)) {
    db.createObjectStore(SALES_STORE_NAME, { keyPath: 'id', autoIncrement: true })
  }
  if (!db.objectStoreNames.contains(RAMOS_STORE_NAME)) {
    db.createObjectStore(RAMOS_STORE_NAME, { keyPath: 'id' })
  }
  if (!db.objectStoreNames.contains(LOG_STORE_NAME)) {
    db.createObjectStore(LOG_STORE_NAME, { keyPath: 'id', autoIncrement: true })
  }
  if (!db.objectStoreNames.contains(STOCK_MOVEMENTS_STORE_NAME)) {
    db.createObjectStore(STOCK_MOVEMENTS_STORE_NAME, { keyPath: 'id', autoIncrement: true })
  }
  if (!db.objectStoreNames.contains(BACKUP_REGISTRY_STORE_NAME)) {
    db.createObjectStore(BACKUP_REGISTRY_STORE_NAME, { keyPath: 'id' })
  }
}

export function openDB() {
  return new Promise((resolve, reject) => {
    // Open without an explicit version to avoid VersionError if the DB is already newer.
    const request = indexedDB.open(DB_NAME)

    request.onerror = () => reject(request.error)

    request.onupgradeneeded = (event) => {
      const db = event.target.result
      createMissingStores(db)
    }

    request.onsuccess = (event) => {
      const db = event.target.result
      // Older DBs may be missing stores; upgrade only when necessary.
      const missing = REQUIRED_STORES.filter((store) => !db.objectStoreNames.contains(store))

      if (missing.length === 0) {
        resolve(db)
        return
      }

      db.close()
      const upgradeRequest = indexedDB.open(DB_NAME, db.version + 1)

      upgradeRequest.onerror = () => reject(upgradeRequest.error)
      upgradeRequest.onupgradeneeded = (upgradeEvent) => {
        createMissingStores(upgradeEvent.target.result)
      }
      upgradeRequest.onsuccess = () => resolve(upgradeRequest.result)
    }
  })
}
