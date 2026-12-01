const SETTINGS_KEY = 'fruteria-settings'

export function getStoredSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw == null) return null
    return JSON.parse(raw)
  } catch (error) {
    console.error('Error al leer la configuración guardada:', error)
    return null
  }
}

export function saveStoredSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  return settings
}

export function createLocalStorageSettingsRepository() {
  return {
    get: getStoredSettings,
    save: saveStoredSettings,
  }
}
