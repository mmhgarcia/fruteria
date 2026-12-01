import { createIndexedDbInventoryRepository } from './adapters/persistence/indexeddb/indexedDbInventoryRepository'
import { createLocalStorageInventorySettingsRepository } from './adapters/storage/localStorage/inventorySettingsRepository'
import {
  createGetProductInventoryMovements,
  createGetRecentInventoryMovements,
  createDeductStockForSale,
} from './application/use-cases/getInventoryMovements'
import { createGetInventoryOverview } from './application/use-cases/getInventoryOverview'
import { createGetInventoryValuation } from './application/use-cases/getInventoryValuation'
import { createGetInventoryValuationMethod } from './application/use-cases/getInventoryValuationMethod'
import { createRegisterInventoryMovement } from './application/use-cases/registerInventoryMovement'
import { createSetInventoryMinimumStock } from './application/use-cases/setInventoryMinimumStock'

export function createInventoryFeature({
  inventoryRepository = createIndexedDbInventoryRepository(),
  settingsRepository = createLocalStorageInventorySettingsRepository(),
} = {}) {
  return Object.freeze({
    registerInventoryMovement: createRegisterInventoryMovement({
      inventoryRepository,
      settingsRepository,
    }),
    deductStockForSale: createDeductStockForSale({ inventoryRepository }),
    getRecentInventoryMovements: createGetRecentInventoryMovements({ inventoryRepository }),
    getProductInventoryMovements: createGetProductInventoryMovements({ inventoryRepository }),
    getInventoryValuationMethod: createGetInventoryValuationMethod({ settingsRepository }),
    getInventoryOverview: createGetInventoryOverview({
      inventoryRepository,
      settingsRepository,
    }),
    setInventoryMinimumStock: createSetInventoryMinimumStock({ inventoryRepository }),
    getInventoryValuation: createGetInventoryValuation({
      inventoryRepository,
      settingsRepository,
    }),
  })
}
