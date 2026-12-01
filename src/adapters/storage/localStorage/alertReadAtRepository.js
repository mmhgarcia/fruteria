const ALERT_READ_AT_KEY = 'fruteria-alert-read-at'

export function getStoredAlertReadAt() {
  try {
    const timestamp = localStorage.getItem(ALERT_READ_AT_KEY)
    if (!timestamp) return null
    if (!Number.isFinite(new Date(timestamp).getTime())) {
      console.error('La fecha de lectura de alertas almacenada no es válida.')
      return null
    }
    return timestamp
  } catch (error) {
    console.error('Error al leer la fecha de lectura de alertas:', error)
    return null
  }
}

export function setStoredAlertReadAt(timestamp) {
  localStorage.setItem(ALERT_READ_AT_KEY, timestamp)
  return timestamp
}

export function createLocalStorageAlertReadAtRepository() {
  return {
    get: getStoredAlertReadAt,
    set: setStoredAlertReadAt,
  }
}
