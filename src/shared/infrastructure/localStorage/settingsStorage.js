const SETTINGS_KEY = 'fruteria-settings'

export function getStoredSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw == null) return null
    const settings = JSON.parse(raw)
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      console.error('La configuración guardada no tiene un formato válido.')
      return null
    }
    return settings
  } catch (error) {
    console.error('Error al leer la configuración guardada:', error)
    return null
  }
}

export function saveStoredSettings(settings) {
  const currentSettings = getStoredSettings() || {}
  const updatedSettings = { ...currentSettings, ...settings }
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(updatedSettings))
  return updatedSettings
}
