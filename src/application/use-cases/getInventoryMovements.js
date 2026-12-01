/**
 * @param {{ inventoryRepository: import('../ports/inventoryRepository').InventoryRepository }} dependencies
 */
export function createGetRecentInventoryMovements({ inventoryRepository }) {
  return function getRecentInventoryMovements(limit = 200) {
    return inventoryRepository.getRecentMovements(limit)
  }
}

/**
 * @param {{ inventoryRepository: import('../ports/inventoryRepository').InventoryRepository }} dependencies
 */
export function createGetProductInventoryMovements({ inventoryRepository }) {
  return function getProductInventoryMovements(productId, options) {
    if (productId == null) throw new Error('productId requerido')
    return inventoryRepository.getMovementsByProduct(productId, options)
  }
}

/**
 * @param {{ inventoryRepository: import('../ports/inventoryRepository').InventoryRepository }} dependencies
 */
export function createDeductStockForSale({ inventoryRepository }) {
  return async function deductStockForSale(items) {
    if (!Array.isArray(items)) throw new Error('items debe ser un array')
    for (const item of items) {
      if (item?.id == null) throw new Error('Cada item requiere un id de producto')
      if (!Number.isFinite(Number(item.qty)) || Number(item.qty) <= 0) {
        throw new Error('Cada item requiere una cantidad mayor que cero')
      }
    }
    return inventoryRepository.deductStockForSale(items)
  }
}
