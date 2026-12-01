const SESSION_KEY = 'fruteria-auth-session'
const PIN_BLOCK_KEY = 'fruteria-pin-blocked-until'

export function getStoredAdminSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (error) {
    console.error('Error al leer la sesión administrativa:', error)
    return null
  }
}

export function saveStoredAdminSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function clearStoredAdminSession() {
  localStorage.removeItem(SESSION_KEY)
}

export function getStoredPinBlockUntil() {
  try {
    return localStorage.getItem(PIN_BLOCK_KEY)
  } catch (error) {
    console.error('Error al leer el bloqueo de PIN:', error)
    return null
  }
}

export function setStoredPinBlockUntil(timestamp) {
  localStorage.setItem(PIN_BLOCK_KEY, timestamp)
  return timestamp
}

export function clearStoredPinBlock() {
  localStorage.removeItem(PIN_BLOCK_KEY)
}

export function createLocalStorageAdminSessionRepository() {
  return {
    getSession: getStoredAdminSession,
    saveSession: saveStoredAdminSession,
    clearSession: clearStoredAdminSession,
    getPinBlockUntil: getStoredPinBlockUntil,
    setPinBlockUntil: setStoredPinBlockUntil,
    clearPinBlock: clearStoredPinBlock,
  }
}
