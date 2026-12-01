/**
 * @typedef {object} InventoryRepository
 * @property {(command: object) => Promise<{ movement: object, product: object }>} registerMovement
 * @property {() => Promise<object[]>} getProducts
 * @property {(limit?: number) => Promise<object[]>} getRecentMovements
 * @property {(productId: number, stockMin: number|null) => Promise<object>} setStockMinimum
 */

export {}
