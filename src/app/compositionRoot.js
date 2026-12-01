import { createIndexedDbSalesRepository } from '../adapters/persistence/indexeddb/indexedDbSalesRepository'
import { createIndexedDbInventoryRepository } from '../adapters/persistence/indexeddb/indexedDbInventoryRepository'
import { createLocalStorageInventorySettingsRepository } from '../adapters/storage/localStorage/inventorySettingsRepository'
import { createConfirmSale } from '../application/use-cases/confirmSale'
import { createRegisterInventoryMovement } from '../application/use-cases/registerInventoryMovement'
import { createGetInventoryValuationMethod } from '../application/use-cases/getInventoryValuationMethod'
import { createGetInventoryOverview } from '../application/use-cases/getInventoryOverview'
import { createSetInventoryMinimumStock } from '../application/use-cases/setInventoryMinimumStock'
import { createGetInventoryValuation } from '../application/use-cases/getInventoryValuation'
import { createIndexedDbCatalogRepository } from '../adapters/persistence/indexeddb/indexedDbCatalogRepository'
import { createIndexedDbExchangeRateRepository } from '../adapters/persistence/indexeddb/indexedDbExchangeRateRepository'
import { createLocalStorageActiveExchangeRateRepository } from '../adapters/storage/localStorage/activeExchangeRateRepository'
import { createLocalStorageSettingsRepository } from '../adapters/storage/localStorage/settingsRepository'
import {
  createGetCatalogProducts,
  createSaveCatalogProduct,
  createDeleteCatalogProduct,
  createSeedCatalogProducts,
} from '../application/use-cases/catalogProducts'
import {
  createGetCatalogCategories,
  createSaveCatalogCategory,
  createDeleteCatalogCategory,
  createReorderCatalogCategories,
  createSeedCatalogCategories,
} from '../application/use-cases/catalogCategories'
import {
  createGetCatalogRamos,
  createSaveCatalogRamo,
  createDeleteCatalogRamo,
} from '../application/use-cases/catalogRamos'
import {
  createGetSalesSummaryReport,
  createGetBestSellingReport,
  createGetDailyTicketsReport,
  createGetDashboardSalesReport,
} from '../application/use-cases/getSalesReports'
import {
  createDeductStockForSale,
  createGetProductInventoryMovements,
  createGetRecentInventoryMovements,
} from '../application/use-cases/getInventoryMovements'
import {
  createAddExchangeRate,
  createDeleteExchangeRate,
  createGetActiveExchangeRate,
  createGetExchangeRates,
  createGetLatestExchangeRate,
  createSetActiveExchangeRate,
  createUpdateExchangeRate,
} from '../application/use-cases/manageExchangeRates'
import { createGetSettings, createSaveSettings } from '../application/use-cases/manageSettings'

const salesRepository = createIndexedDbSalesRepository()
const inventoryRepository = createIndexedDbInventoryRepository()
const inventorySettingsRepository = createLocalStorageInventorySettingsRepository()
const catalogRepository = createIndexedDbCatalogRepository()
const exchangeRateRepository = createIndexedDbExchangeRateRepository()
const activeExchangeRateRepository = createLocalStorageActiveExchangeRateRepository()
const settingsRepository = createLocalStorageSettingsRepository()

export const confirmSale = createConfirmSale({ salesRepository })
export const getSalesSummaryReport = createGetSalesSummaryReport({ salesRepository })
export const getBestSellingReport = createGetBestSellingReport({ salesRepository })
export const getDailyTicketsReport = createGetDailyTicketsReport({ salesRepository })
export const getDashboardSalesReport = createGetDashboardSalesReport({ salesRepository })
export const registerInventoryMovement = createRegisterInventoryMovement({
  inventoryRepository,
  settingsRepository: inventorySettingsRepository,
})
export const deductStockForSale = createDeductStockForSale({ inventoryRepository })
export const getRecentInventoryMovements = createGetRecentInventoryMovements({ inventoryRepository })
export const getProductInventoryMovements = createGetProductInventoryMovements({ inventoryRepository })
export const getInventoryValuationMethod = createGetInventoryValuationMethod({
  settingsRepository: inventorySettingsRepository,
})
export const getInventoryOverview = createGetInventoryOverview({
  inventoryRepository,
  settingsRepository: inventorySettingsRepository,
})
export const setInventoryMinimumStock = createSetInventoryMinimumStock({
  inventoryRepository,
})
export const getInventoryValuation = createGetInventoryValuation({
  inventoryRepository,
  settingsRepository: inventorySettingsRepository,
})
export const getCatalogProducts = createGetCatalogProducts({ catalogRepository })
export const saveCatalogProduct = createSaveCatalogProduct({ catalogRepository })
export const deleteCatalogProduct = createDeleteCatalogProduct({ catalogRepository })
export const seedCatalogProducts = createSeedCatalogProducts({ catalogRepository })
export const getCatalogCategories = createGetCatalogCategories({ catalogRepository })
export const saveCatalogCategory = createSaveCatalogCategory({ catalogRepository })
export const deleteCatalogCategory = createDeleteCatalogCategory({ catalogRepository })
export const reorderCatalogCategories = createReorderCatalogCategories({ catalogRepository })
export const seedCatalogCategories = createSeedCatalogCategories({ catalogRepository })
export const getCatalogRamos = createGetCatalogRamos({ catalogRepository })
export const saveCatalogRamo = createSaveCatalogRamo({ catalogRepository })
export const deleteCatalogRamo = createDeleteCatalogRamo({ catalogRepository })
export const getExchangeRates = createGetExchangeRates({ exchangeRateRepository })
export const addExchangeRate = createAddExchangeRate({ exchangeRateRepository })
export const updateExchangeRate = createUpdateExchangeRate({ exchangeRateRepository })
export const deleteExchangeRate = createDeleteExchangeRate({ exchangeRateRepository })
export const getLatestExchangeRate = createGetLatestExchangeRate({ exchangeRateRepository })
export const getActiveExchangeRate = createGetActiveExchangeRate({ activeExchangeRateRepository })
export const setActiveExchangeRate = createSetActiveExchangeRate({ activeExchangeRateRepository })
export const getApplicationSettings = createGetSettings({ settingsRepository })
export const saveApplicationSettings = createSaveSettings({ settingsRepository })
