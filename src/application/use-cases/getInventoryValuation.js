import { calculateInventoryValuation } from '../../domain/inventory/inventoryValuation'

/**
 * @param {{
 *   inventoryRepository: import('../ports/inventoryRepository').InventoryRepository,
 *   settingsRepository: import('../ports/inventorySettingsRepository').InventorySettingsRepository
 * }} dependencies
 */
export function createGetInventoryValuation({ inventoryRepository, settingsRepository }) {
  return async function getInventoryValuation({ products, ramoId } = {}) {
    const [valuationProducts, method] = await Promise.all([
      Array.isArray(products) ? products : inventoryRepository.getProducts(),
      settingsRepository.getValuationMethod(),
    ])

    return calculateInventoryValuation({
      products: valuationProducts,
      ramoId,
      method,
      generatedAt: new Date().toISOString(),
    })
  }
}
