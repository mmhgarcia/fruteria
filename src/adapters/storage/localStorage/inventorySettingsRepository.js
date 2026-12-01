import { VALUATION_METHODS } from '../../../domain/inventory/inventoryMovement'

const SETTINGS_KEY = 'fruteria-settings'

export function getStoredValuationMethod() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return VALUATION_METHODS.WEIGHTED_AVG
    const settings = JSON.parse(raw)
    const method = settings.valuationMethod
    if (method && Object.values(VALUATION_METHODS).includes(method)) {
      return method
    }
  } catch {
    return VALUATION_METHODS.WEIGHTED_AVG
  }
  return VALUATION_METHODS.WEIGHTED_AVG
}

export function createLocalStorageInventorySettingsRepository() {
  return { getValuationMethod: getStoredValuationMethod }
}
