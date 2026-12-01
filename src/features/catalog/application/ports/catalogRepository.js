/**
 * Port implemented by the catalog persistence adapter.
 * @typedef {object} CatalogRepository
 * @property {() => Promise<object[]>} getProducts
 * @property {(product: object) => Promise<number|string>} addProduct
 * @property {(product: object) => Promise<number|string>} updateProduct
 * @property {(id: number|string) => Promise<void>} deleteProduct
 * @property {(defaultProducts: object[]) => Promise<object[]>} seedProducts
 * @property {() => Promise<object[]>} getCategories
 * @property {(category: object) => Promise<string>} addCategory
 * @property {(category: object) => Promise<string>} updateCategory
 * @property {(id: string) => Promise<void>} deleteCategory
 * @property {(categories: object[]) => Promise<object[]>} reorderCategories
 * @property {(defaultCategories: object[]) => Promise<object[]>} seedCategories
 * @property {() => Promise<object[]>} getRamos
 * @property {(defaultRamos: object[]) => Promise<object[]>} seedRamos
 * @property {(ramo: object) => Promise<string>} addRamo
 * @property {(ramo: object) => Promise<string>} updateRamo
 * @property {(id: string) => Promise<void>} deleteRamo
 */

export {}
