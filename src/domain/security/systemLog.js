export const SYSTEM_LOG_TYPES = Object.freeze({
  INFO: 'INFO',
  WARNING: 'WARNING',
  ERROR: 'ERROR',
  FATAL: 'FATAL',
  ALERT: 'ALERT',
})

export function createSystemLog({ type, message, details = {}, timestamp }) {
  if (!Object.values(SYSTEM_LOG_TYPES).includes(type)) {
    throw new Error(`Tipo de log inválido: ${type}`)
  }
  if (typeof message !== 'string' || !message.trim()) {
    throw new Error('El mensaje del log es obligatorio')
  }

  const entry = {
    type,
    message,
    details,
    timestamp: timestamp || new Date().toISOString(),
  }
  return sanitizeSystemLogEntry(entry).entry
}

export function sanitizeSystemLogEntry(entry) {
  if (!entry.details || typeof entry.details !== 'object') {
    return { entry, changed: false }
  }
  if (!Object.prototype.hasOwnProperty.call(entry.details, 'pinIngresado')) {
    return { entry, changed: false }
  }

  const details = { ...entry.details }
  delete details.pinIngresado
  return { entry: { ...entry, details }, changed: true }
}

export function filterSystemLogs(logs, { type, limit } = {}) {
  let filtered = type ? logs.filter((log) => log.type === type) : [...logs]
  filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
  if (limit > 0) filtered = filtered.slice(0, limit)
  return filtered
}

export function countUnreadAlerts(logs, readAt) {
  const readAtTime = readAt ? new Date(readAt).getTime() : NaN
  const hasValidReadAt = Number.isFinite(readAtTime)
  return logs.filter((log) => (
    log.type === SYSTEM_LOG_TYPES.ALERT
    && (!hasValidReadAt || new Date(log.timestamp).getTime() > readAtTime)
  )).length
}
