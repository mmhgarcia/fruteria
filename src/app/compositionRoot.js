import { createIndexedDbSalesRepository } from '../adapters/persistence/indexeddb/indexedDbSalesRepository'
import { createIndexedDbInventoryRepository } from '../adapters/persistence/indexeddb/indexedDbInventoryRepository'
import { createLocalStorageInventorySettingsRepository } from '../adapters/storage/localStorage/inventorySettingsRepository'
import { createConfirmSale } from '../application/use-cases/confirmSale'
import { createRegisterInventoryMovement } from '../application/use-cases/registerInventoryMovement'
import { createGetInventoryValuationMethod } from '../application/use-cases/getInventoryValuationMethod'
import { createGetInventoryOverview } from '../application/use-cases/getInventoryOverview'
import { createSetInventoryMinimumStock } from '../application/use-cases/setInventoryMinimumStock'
import { createGetInventoryValuation } from '../application/use-cases/getInventoryValuation'
import { createIndexedDbCatalogRepository } from '../features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository'
import { createIndexedDbExchangeRateRepository } from '../adapters/persistence/indexeddb/indexedDbExchangeRateRepository'
import { createIndexedDbSystemLogRepository } from '../adapters/persistence/indexeddb/indexedDbSystemLogRepository'
import { createLocalStorageActiveExchangeRateRepository } from '../adapters/storage/localStorage/activeExchangeRateRepository'
import { createLocalStorageAdminSessionRepository } from '../adapters/storage/localStorage/adminSessionRepository'
import { createLocalStorageAlertReadAtRepository } from '../adapters/storage/localStorage/alertReadAtRepository'
import { createLocalStorageSettingsRepository } from '../adapters/storage/localStorage/settingsRepository'
import { createWebCryptoPinHasher } from '../adapters/security/webCryptoPinHasher'
import {
  createGetCatalogProducts,
  createSaveCatalogProduct,
  createDeleteCatalogProduct,
  createSeedCatalogProducts,
} from '../features/catalog/application/use-cases/catalogProducts'
import {
  createGetCatalogCategories,
  createSaveCatalogCategory,
  createDeleteCatalogCategory,
  createReorderCatalogCategories,
  createSeedCatalogCategories,
} from '../features/catalog/application/use-cases/catalogCategories'
import {
  createGetCatalogRamos,
  createSaveCatalogRamo,
  createSeedCatalogRamos,
  createDeleteCatalogRamo,
} from '../features/catalog/application/use-cases/catalogRamos'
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
import {
  createAddSystemLog,
  createClearSystemLogs,
  createGetSystemLogs,
  createGetUnreadAlertCount,
  createMarkAlertsRead,
} from '../application/use-cases/manageSystemLogs'
import {
  createBlockPinAttempts,
  createEndAdminSession,
  createGetAdminSession,
  createGetPinBlockUntil,
  createGetRemainingAdminSessionTime,
  createStartAdminSession,
  PIN_CONFIG,
} from '../application/use-cases/manageAdminSession'
import { createHashAdminPin, createVerifyAdminPin } from '../application/use-cases/verifyAdminPin'
import { SYSTEM_LOG_TYPES } from '../domain/security/systemLog'

const salesRepository = createIndexedDbSalesRepository()
const inventoryRepository = createIndexedDbInventoryRepository()
const inventorySettingsRepository = createLocalStorageInventorySettingsRepository()
const catalogRepository = createIndexedDbCatalogRepository()
const exchangeRateRepository = createIndexedDbExchangeRateRepository()
const activeExchangeRateRepository = createLocalStorageActiveExchangeRateRepository()
const settingsRepository = createLocalStorageSettingsRepository()
const systemLogRepository = createIndexedDbSystemLogRepository()
const alertReadAtRepository = createLocalStorageAlertReadAtRepository()
const adminSessionRepository = createLocalStorageAdminSessionRepository()
const pinHasher = createWebCryptoPinHasher()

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
export const catalogUseCases = Object.freeze({
  getCatalogProducts: createGetCatalogProducts({ catalogRepository }),
  saveCatalogProduct: createSaveCatalogProduct({ catalogRepository }),
  deleteCatalogProduct: createDeleteCatalogProduct({ catalogRepository }),
  seedCatalogProducts: createSeedCatalogProducts({ catalogRepository }),
  getCatalogCategories: createGetCatalogCategories({ catalogRepository }),
  saveCatalogCategory: createSaveCatalogCategory({ catalogRepository }),
  deleteCatalogCategory: createDeleteCatalogCategory({ catalogRepository }),
  reorderCatalogCategories: createReorderCatalogCategories({ catalogRepository }),
  seedCatalogCategories: createSeedCatalogCategories({ catalogRepository }),
  getCatalogRamos: createGetCatalogRamos({ catalogRepository }),
  saveCatalogRamo: createSaveCatalogRamo({ catalogRepository }),
  seedCatalogRamos: createSeedCatalogRamos({ catalogRepository }),
  deleteCatalogRamo: createDeleteCatalogRamo({ catalogRepository }),
})

export const {
  getCatalogProducts,
  saveCatalogProduct,
  deleteCatalogProduct,
  seedCatalogProducts,
  getCatalogCategories,
  saveCatalogCategory,
  deleteCatalogCategory,
  reorderCatalogCategories,
  seedCatalogCategories,
  getCatalogRamos,
  saveCatalogRamo,
  seedCatalogRamos,
  deleteCatalogRamo,
} = catalogUseCases
export const getExchangeRates = createGetExchangeRates({ exchangeRateRepository })
export const addExchangeRate = createAddExchangeRate({ exchangeRateRepository })
export const updateExchangeRate = createUpdateExchangeRate({ exchangeRateRepository })
export const deleteExchangeRate = createDeleteExchangeRate({ exchangeRateRepository })
export const getLatestExchangeRate = createGetLatestExchangeRate({ exchangeRateRepository })
export const getActiveExchangeRate = createGetActiveExchangeRate({ activeExchangeRateRepository })
export const setActiveExchangeRate = createSetActiveExchangeRate({ activeExchangeRateRepository })
export const getApplicationSettings = createGetSettings({ settingsRepository })
export const saveApplicationSettings = createSaveSettings({ settingsRepository })
export const addSystemLog = createAddSystemLog({ systemLogRepository })
export const getSystemLogs = createGetSystemLogs({ systemLogRepository })
export const clearSystemLogs = createClearSystemLogs({ systemLogRepository })
export const getUnreadAlertCount = createGetUnreadAlertCount({
  systemLogRepository,
  alertReadAtRepository,
})
export const getAlertReadAt = alertReadAtRepository.get
export const markAlertsRead = createMarkAlertsRead({ alertReadAtRepository })
export const startAdminSession = createStartAdminSession({ adminSessionRepository })
export const getAdminSession = createGetAdminSession({ adminSessionRepository })
export const isAdminSessionActive = () => getAdminSession() !== null
export const endAdminSession = createEndAdminSession({ adminSessionRepository })
export const getPinBlockUntil = createGetPinBlockUntil({ adminSessionRepository })
export const blockPinAttempts = createBlockPinAttempts({ adminSessionRepository })
export const getRemainingAdminSessionTime = createGetRemainingAdminSessionTime({
  getAdminSession,
})
export const hashAdminPin = createHashAdminPin({ pinHasher })
export const verifyAdminPin = createVerifyAdminPin({ pinHasher })
export { PIN_CONFIG, SYSTEM_LOG_TYPES }
