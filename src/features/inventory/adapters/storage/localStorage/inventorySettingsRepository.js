import { VALUATION_METHODS } from '../../../domain/inventoryMovement'
import { getStoredSettings } from '../../../../../shared/infrastructure/localStorage/settingsStorage'

export function getStoredValuationMethod() {
  const method = getStoredSettings()?.valuationMethod
  if (method && Object.values(VALUATION_METHODS).includes(method)) {
    return method
  }
  return VALUATION_METHODS.WEIGHTED_AVG
}

export function createLocalStorageInventorySettingsRepository() {
  return { getValuationMethod: getStoredValuationMethod }
}
