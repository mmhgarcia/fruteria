const DB_NAME = 'fruteria-db'
export const DB_VERSION = 9

export const INDEXEDDB_STORE_DEFINITIONS = {
  products: { keyPath: 'id', autoIncrement: true, includeInBackup: true },
  categories: { keyPath: 'id', includeInBackup: true },
  historico_tasas: { keyPath: 'id', autoIncrement: true, includeInBackup: true },
  sales: { keyPath: 'id', autoIncrement: true, includeInBackup: true },
  ramos: { keyPath: 'id', includeInBackup: true },
  logs: { keyPath: 'id', autoIncrement: true, includeInBackup: true },
  stock_movements: { keyPath: 'id', autoIncrement: true, includeInBackup: true },
  backup_registry: { keyPath: 'id', includeInBackup: false },
}

export const BUSINESS_STORES = Object.entries(INDEXEDDB_STORE_DEFINITIONS)
  .filter(([, definition]) => definition.includeInBackup)
  .map(([storeName]) => storeName)

function createStoreIfMissing(db, storeName) {
  if (db.objectStoreNames.contains(storeName)) return

  const { keyPath, autoIncrement = false } = INDEXEDDB_STORE_DEFINITIONS[storeName]
  db.createObjectStore(storeName, { keyPath, autoIncrement })
}

const migrations = {
  1: (db) => createStoreIfMissing(db, 'products'),
  2: (db) => createStoreIfMissing(db, 'categories'),
  3: (db) => createStoreIfMissing(db, 'historico_tasas'),
  4: (db) => createStoreIfMissing(db, 'sales'),
  5: (db) => createStoreIfMissing(db, 'ramos'),
  6: (db) => createStoreIfMissing(db, 'logs'),
  7: (db) => createStoreIfMissing(db, 'stock_movements'),
  8: (db) => createStoreIfMissing(db, 'backup_registry'),
  9: (db) => {
    for (const storeName of Object.keys(INDEXEDDB_STORE_DEFINITIONS)) {
      createStoreIfMissing(db, storeName)
    }
  },
}

function runMigrations(db, oldVersion, newVersion) {
  for (let version = oldVersion + 1; version <= newVersion; version += 1) {
    const migrate = migrations[version]
    if (!migrate) throw new Error(`Falta la migración IndexedDB para la versión ${version}`)
    migrate(db)
  }
}

export function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    let migrationError = null
    let blocked = false

    request.onerror = () => reject(migrationError || request.error)

    request.onblocked = () => {
      blocked = true
      reject(new Error('La base de datos está abierta en otra pestaña. Ciérrala y vuelve a intentar.'))
    }

    request.onupgradeneeded = (event) => {
      try {
        runMigrations(event.target.result, event.oldVersion, DB_VERSION)
      } catch (error) {
        migrationError = error
        event.target.transaction.abort()
      }
    }

    request.onsuccess = (event) => {
      const db = event.target.result
      if (blocked) {
        db.close()
        return
      }

      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}
