const ACTIVE_RATE_KEY = 'fruteria-tasa'
const DEFAULT_RATE = 36.5

export function getStoredActiveExchangeRate() {
  try {
    const raw = localStorage.getItem(ACTIVE_RATE_KEY)
    if (raw == null) return DEFAULT_RATE
    const rate = Number(JSON.parse(raw))
    if (Number.isFinite(rate) && rate > 0) return rate
    console.error('La tasa activa almacenada no es válida; se usará la tasa predeterminada.')
  } catch (error) {
    console.error('Error al leer la tasa activa almacenada:', error)
  }
  return DEFAULT_RATE
}

export function setStoredActiveExchangeRate(rate) {
  localStorage.setItem(ACTIVE_RATE_KEY, JSON.stringify(rate))
  return rate
}

export function createLocalStorageActiveExchangeRateRepository() {
  return {
    get: getStoredActiveExchangeRate,
    set: setStoredActiveExchangeRate,
  }
}
