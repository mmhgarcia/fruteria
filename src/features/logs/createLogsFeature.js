import { createIndexedDbSystemLogRepository } from './adapters/persistence/indexeddb/indexedDbSystemLogRepository'
import { createLocalStorageAlertReadAtRepository } from './adapters/storage/localStorage/alertReadAtRepository'
import {
  createAddSystemLog,
  createClearSystemLogs,
  createGetAlertReadAt,
  createGetSystemLogs,
  createGetUnreadAlertCount,
  createMarkAlertsRead,
} from './application/use-cases/manageSystemLogs'

export function createLogsFeature({
  systemLogRepository = createIndexedDbSystemLogRepository(),
  alertReadAtRepository = createLocalStorageAlertReadAtRepository(),
} = {}) {
  return Object.freeze({
    addSystemLog: createAddSystemLog({ systemLogRepository }),
    getSystemLogs: createGetSystemLogs({ systemLogRepository }),
    clearSystemLogs: createClearSystemLogs({ systemLogRepository }),
    getUnreadAlertCount: createGetUnreadAlertCount({
      systemLogRepository,
      alertReadAtRepository,
    }),
    getAlertReadAt: createGetAlertReadAt({ alertReadAtRepository }),
    markAlertsRead: createMarkAlertsRead({ alertReadAtRepository }),
  })
}
