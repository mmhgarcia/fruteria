import {
  countUnreadAlerts,
  createSystemLog,
  filterSystemLogs,
} from '../../domain/systemLog'

export function createAddSystemLog({ systemLogRepository, clock = () => new Date() }) {
  return function addSystemLog(type, message, details = {}) {
    return systemLogRepository.add(createSystemLog({
      type,
      message,
      details,
      timestamp: clock().toISOString(),
    }))
  }
}

export function createGetSystemLogs({ systemLogRepository }) {
  return async function getSystemLogs(options = {}) {
    return filterSystemLogs(await systemLogRepository.getAll(), options)
  }
}

export function createClearSystemLogs({ systemLogRepository }) {
  return function clearSystemLogs() {
    return systemLogRepository.clear()
  }
}

export function createGetUnreadAlertCount({ systemLogRepository, alertReadAtRepository }) {
  return async function getUnreadAlertCount() {
    const [logs, readAt] = await Promise.all([
      systemLogRepository.getAll(),
      alertReadAtRepository.get(),
    ])
    return countUnreadAlerts(logs, readAt)
  }
}

export function createGetAlertReadAt({ alertReadAtRepository }) {
  return function getAlertReadAt() {
    return alertReadAtRepository.get()
  }
}

export function createMarkAlertsRead({ alertReadAtRepository, clock = () => new Date() }) {
  return function markAlertsRead() {
    return alertReadAtRepository.set(clock().toISOString())
  }
}
