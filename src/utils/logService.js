import {
  addSystemLog,
  clearSystemLogs,
  getSystemLogs,
  SYSTEM_LOG_TYPES,
} from '../app/compositionRoot'

export const LOG_TYPES = SYSTEM_LOG_TYPES
export const addLog = addSystemLog
export const getLogs = getSystemLogs
export const clearLogs = clearSystemLogs
