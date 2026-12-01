import { createIndexedDbSalesRepository } from '../features/checkout/adapters/persistence/indexeddb/indexedDbSalesRepository'
import { createCheckoutFeature } from '../features/checkout/createCheckoutFeature'
import { createIndexedDbSalesReportsRepository } from '../features/reports/adapters/persistence/indexeddb/indexedDbSalesReportsRepository'
import { createReportsFeature } from '../features/reports/createReportsFeature'
import { createIndexedDbExchangeRateRepository } from '../features/exchange-rates/adapters/persistence/indexeddb/indexedDbExchangeRateRepository'
import { createLocalStorageActiveExchangeRateRepository } from '../features/exchange-rates/adapters/storage/localStorage/activeExchangeRateRepository'
import { createExchangeRatesFeature } from '../features/exchange-rates/createExchangeRatesFeature'
import { createInventoryFeature } from '../features/inventory/createInventoryFeature'
import { createIndexedDbCatalogRepository } from '../features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository'
import { createIndexedDbSystemLogRepository } from '../features/logs/adapters/persistence/indexeddb/indexedDbSystemLogRepository'
import { createLocalStorageAlertReadAtRepository } from '../features/logs/adapters/storage/localStorage/alertReadAtRepository'
import { createLogsFeature } from '../features/logs/createLogsFeature'
import { createSecurityFeature } from '../features/security/createSecurityFeature'
import { createLocalStorageAdminSessionRepository } from '../features/security/adapters/storage/localStorage/adminSessionRepository'
import { createLocalStorageSettingsRepository } from '../features/settings/adapters/storage/localStorage/settingsRepository'
import { createWebCryptoPinHasher } from '../features/security/adapters/security/webCryptoPinHasher'
import { createSettingsFeature } from '../features/settings/createSettingsFeature'
import { createBackupFeature } from '../features/backup/createBackupFeature'
import { createIndexedDbBackupRepository } from '../features/backup/adapters/persistence/indexeddb/indexedDbBackupRepository'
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
import { SYSTEM_LOG_TYPES, sanitizeSystemLogEntry } from '../features/logs/domain/systemLog'
import { PIN_CONFIG } from '../features/security/domain/adminSession'

const salesRepository = createIndexedDbSalesRepository()
const reportsRepository = createIndexedDbSalesReportsRepository()
export const inventoryUseCases = createInventoryFeature()
const catalogRepository = createIndexedDbCatalogRepository()
const exchangeRateRepository = createIndexedDbExchangeRateRepository()
const activeExchangeRateRepository = createLocalStorageActiveExchangeRateRepository()
const settingsRepository = createLocalStorageSettingsRepository()
const systemLogRepository = createIndexedDbSystemLogRepository()
const alertReadAtRepository = createLocalStorageAlertReadAtRepository()
const adminSessionRepository = createLocalStorageAdminSessionRepository()
const pinHasher = createWebCryptoPinHasher()
export const exchangeRatesUseCases = createExchangeRatesFeature({
  exchangeRateRepository,
  activeExchangeRateRepository,
})
export const logsUseCases = createLogsFeature({
  systemLogRepository,
  alertReadAtRepository,
})
const securityAuditPort = {
  recordFailedPinAttempts: (details) => logsUseCases.addSystemLog(
    SYSTEM_LOG_TYPES.ALERT,
    'Acceso no autorizado - 3 intentos fallidos de PIN',
    details,
  ),
}
export const securityUseCases = createSecurityFeature({
  adminSessionRepository,
  pinHasher,
  securityAuditPort,
})
export const backupUseCases = createBackupFeature({
  backupRepository: createIndexedDbBackupRepository({ sanitizeSystemLogEntry }),
  securityPort: { hashAdminPin: securityUseCases.hashAdminPin },
  auditPort: {
    addLog: (type, message, details) => logsUseCases.addSystemLog(type, message, details),
  },
})

export const checkoutUseCases = createCheckoutFeature({ salesRepository })
export const { confirmSale } = checkoutUseCases
export const reportsUseCases = createReportsFeature({ reportsRepository })
export const {
  registerInventoryMovement,
  deductStockForSale,
  getRecentInventoryMovements,
  getProductInventoryMovements,
  getInventoryValuationMethod,
  getInventoryOverview,
  setInventoryMinimumStock,
  getInventoryValuation,
} = inventoryUseCases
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
export const {
  getExchangeRates,
  addExchangeRate,
  updateExchangeRate,
  deleteExchangeRate,
  getLatestExchangeRate,
  getActiveExchangeRate,
  setActiveExchangeRate,
} = exchangeRatesUseCases
export const settingsUseCases = createSettingsFeature({ settingsRepository })
export const getApplicationSettings = settingsUseCases.getSettings
export const saveApplicationSettings = settingsUseCases.saveSettings
export const {
  addSystemLog,
  getSystemLogs,
  clearSystemLogs,
  getUnreadAlertCount,
  getAlertReadAt,
  markAlertsRead,
} = logsUseCases
export const {
  startAdminSession,
  getAdminSession,
  isAdminSessionActive,
  endAdminSession,
  getPinBlockUntil,
  blockPinAttempts,
  getRemainingAdminSessionTime,
  hashAdminPin,
  verifyAdminPin,
} = securityUseCases
export { PIN_CONFIG, SYSTEM_LOG_TYPES }
