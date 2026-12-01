/**
 * @param {{ inventoryRepository: import('../ports/inventoryRepository').InventoryRepository }} dependencies
 */
export function createSetInventoryMinimumStock({ inventoryRepository }) {
  return function setInventoryMinimumStock(productId, stockMin) {
    if (!productId) throw new Error('setInventoryMinimumStock: productId requerido')
    if (stockMin != null && (!Number.isFinite(stockMin) || stockMin < 0)) {
      throw new Error('stockMin debe ser un número >= 0 o null')
    }
    return inventoryRepository.setStockMinimum(productId, stockMin)
  }
}
