import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import 'fake-indexeddb/auto'
import {
  BUSINESS_STORES,
  DB_VERSION,
  INDEXEDDB_STORE_DEFINITIONS,
  openDB,
} from '../src/shared/infrastructure/indexeddb/database'

const DB_NAME = 'fruteria-db'
const connections = []

const LEGACY_V7_STORES = {
  products: { keyPath: 'id', autoIncrement: true },
  categories: { keyPath: 'id' },
  historico_tasas: { keyPath: 'id', autoIncrement: true },
  sales: { keyPath: 'id', autoIncrement: true },
  ramos: { keyPath: 'id' },
  logs: { keyPath: 'id', autoIncrement: true },
  stock_movements: { keyPath: 'id', autoIncrement: true },
}

function deleteDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

function openLegacyDatabase(version, stores) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, version)
    request.onupgradeneeded = () => {
      const db = request.result
      for (const [storeName, definition] of Object.entries(stores)) {
        const { keyPath, autoIncrement = false } = definition
        db.createObjectStore(storeName, { keyPath, autoIncrement })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function addProduct(db, product) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('products', 'readwrite')
    transaction.objectStore('products').add(product)
    transaction.oncomplete = resolve
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

function getProduct(db, id) {
  return new Promise((resolve, reject) => {
    const request = db.transaction('products', 'readonly').objectStore('products').get(id)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function track(connection) {
  connections.push(connection)
  return connection
}

beforeEach(async () => {
  await deleteDatabase()
})

afterEach(async () => {
  connections.splice(0).forEach((connection) => connection.close())
  await deleteDatabase()
})

describe('IndexedDB schema migrations', () => {
  it('creates the declared stores and key paths on a fresh install', async () => {
    const db = track(await openDB())

    expect(db.version).toBe(DB_VERSION)
    expect([...db.objectStoreNames].sort()).toEqual(
      Object.keys(INDEXEDDB_STORE_DEFINITIONS).sort()
    )

    for (const [storeName, definition] of Object.entries(INDEXEDDB_STORE_DEFINITIONS)) {
      const store = db.transaction(storeName).objectStore(storeName)
      expect(store.keyPath).toBe(definition.keyPath)
      expect(store.autoIncrement).toBe(definition.autoIncrement ?? false)
    }
    expect(BUSINESS_STORES).not.toContain('backup_registry')
  })

  it('upgrades a version 7 database without losing product data', async () => {
    const legacyDb = track(await openLegacyDatabase(7, LEGACY_V7_STORES))
    await addProduct(legacyDb, { id: 21, name: 'Manzana', price: 2 })
    legacyDb.close()
    connections.splice(connections.indexOf(legacyDb), 1)

    const db = track(await openDB())

    expect(db.version).toBe(DB_VERSION)
    expect([...db.objectStoreNames]).toContain('backup_registry')
    await expect(getProduct(db, 21)).resolves.toEqual({
      id: 21,
      name: 'Manzana',
      price: 2,
    })
  })

  it('opens a legacy version 9 database created by the former repair logic', async () => {
    const legacyDb = track(await openLegacyDatabase(9, INDEXEDDB_STORE_DEFINITIONS))
    await addProduct(legacyDb, { id: 34, name: 'Pera', price: 1.5 })
    legacyDb.close()
    connections.splice(connections.indexOf(legacyDb), 1)

    const db = track(await openDB())

    expect(db.version).toBe(DB_VERSION)
    await expect(getProduct(db, 34)).resolves.toEqual({
      id: 34,
      name: 'Pera',
      price: 1.5,
    })
  })
})
