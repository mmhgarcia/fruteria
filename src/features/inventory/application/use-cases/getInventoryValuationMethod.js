/**
 * @param {{ settingsRepository: import('../ports/inventorySettingsRepository').InventorySettingsRepository }} dependencies
 */
export function createGetInventoryValuationMethod({ settingsRepository }) {
  return function getInventoryValuationMethod() {
    return settingsRepository.getValuationMethod()
  }
}
