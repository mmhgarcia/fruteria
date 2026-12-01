/**
 * @param {{
 *   inventoryRepository: import('../ports/inventoryRepository').InventoryRepository,
 *   settingsRepository: import('../ports/inventorySettingsRepository').InventorySettingsRepository
 * }} dependencies
 */
export function createGetInventoryOverview({ inventoryRepository, settingsRepository }) {
  return async function getInventoryOverview({ movementLimit = 200 } = {}) {
    const [products, recentMovements, valuationMethod] = await Promise.all([
      inventoryRepository.getProducts(),
      inventoryRepository.getRecentMovements(movementLimit),
      settingsRepository.getValuationMethod(),
    ])
    return { products, recentMovements, valuationMethod }
  }
}
