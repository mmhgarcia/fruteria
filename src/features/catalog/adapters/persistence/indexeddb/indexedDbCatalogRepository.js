import { openDB } from '../../../../../shared/infrastructure/indexeddb/database'

function getAll(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly')
    const request = tx.objectStore(storeName).getAll()
    request.onsuccess = () => resolve(request.result || [])
    request.onerror = () => reject(request.error)
  })
}

function addOrPut(db, storeName, value, mode) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite')
    const request = mode === 'put'
      ? tx.objectStore(storeName).put(value)
      : tx.objectStore(storeName).add(value)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function getProducts() {
  return getAll(await openDB(), 'products')
}

async function addProduct(product) {
  return addOrPut(await openDB(), 'products', product, 'add')
}

async function updateProduct(product) {
  return addOrPut(await openDB(), 'products', product, 'put')
}

async function deleteProduct(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('products', 'readwrite')
    const request = tx.objectStore('products').delete(id)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

async function seedProducts(defaultProducts) {
  const existing = await getProducts()
  const existingNames = new Set(existing.map((product) => product.name.toLowerCase()))
  const missing = (defaultProducts || [])
    .filter((product) => !existingNames.has(product.name.toLowerCase()))

  if (missing.length === 0) return existing

  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('products', 'readwrite')
    const store = tx.objectStore('products')
    const added = []

    missing.forEach((product) => {
      const { id, ...productWithoutId } = product
      const request = store.add(productWithoutId)
      request.onsuccess = () => added.push({ ...productWithoutId, id: request.result })
    })

    tx.oncomplete = () => resolve([...existing, ...added])
    tx.onerror = () => reject(tx.error)
  })
}

async function getCategories() {
  return getAll(await openDB(), 'categories')
}

async function addCategory(category) {
  return addOrPut(await openDB(), 'categories', category, 'add')
}

async function updateCategory(category) {
  return addOrPut(await openDB(), 'categories', category, 'put')
}

async function deleteCategory(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const request = db.transaction('categories', 'readwrite').objectStore('categories').delete(id)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

async function reorderCategories(categories) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('categories', 'readwrite')
    const store = tx.objectStore('categories')
    categories.forEach((category) => store.put(category))
    tx.oncomplete = () => resolve(categories)
    tx.onerror = () => reject(tx.error)
  })
}

async function seedCategories(defaultCategories) {
  const existing = await getCategories()
  const existingById = new Map(existing.map((category) => [category.id, category]))
  const missing = (defaultCategories || [])
    .filter((category) => !existingById.has(category.id))

  if (missing.length === 0) {
    const fixed = []
    for (const category of defaultCategories || []) {
      if (existingById.has(category.id) && existingById.get(category.id).ramo !== category.ramo) {
        fixed.push({ ...existingById.get(category.id), ramo: category.ramo })
      }
    }
    if (fixed.length > 0) {
      await reorderCategories(fixed)
    }
    return existing.map((category) => fixed.find((item) => item.id === category.id) || category)
  }

  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('categories', 'readwrite')
    const store = tx.objectStore('categories')
    const result = [...existing]

    missing.forEach((category) => {
      store.put(category)
      result.push(category)
    })

    for (const category of defaultCategories || []) {
      if (existingById.has(category.id) && existingById.get(category.id).ramo !== category.ramo) {
        const fixed = { ...existingById.get(category.id), ramo: category.ramo }
        store.put(fixed)
        const index = result.findIndex((item) => item.id === fixed.id)
        if (index >= 0) result[index] = fixed
      }
    }

    tx.oncomplete = () => resolve(result)
    tx.onerror = () => reject(tx.error)
  })
}

async function getRamos() {
  return getAll(await openDB(), 'ramos')
}

async function seedRamos(defaultRamos) {
  const existing = await getRamos()
  const existingIds = new Set(existing.map((ramo) => ramo.id))
  const missing = defaultRamos
    .filter((ramo) => !existingIds.has(ramo.id))
    .map(({ id, name, icon, activo }) => ({ id, name, icon, activo }))

  if (missing.length === 0) return existing

  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('ramos', 'readwrite')
    const store = tx.objectStore('ramos')
    missing.forEach((ramo) => store.add(ramo))
    tx.oncomplete = () => resolve([...existing, ...missing])
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

async function addRamo(ramo) {
  return addOrPut(await openDB(), 'ramos', ramo, 'add')
}

async function updateRamo(ramo) {
  return addOrPut(await openDB(), 'ramos', ramo, 'put')
}

async function deleteRamo(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const request = db.transaction('ramos', 'readwrite').objectStore('ramos').delete(id)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export function createIndexedDbCatalogRepository() {
  return {
    getProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    seedProducts,
    getCategories,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    seedCategories,
    getRamos,
    seedRamos,
    addRamo,
    updateRamo,
    deleteRamo,
  }
}
