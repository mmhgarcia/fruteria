export function createGetSettings({ settingsRepository }) {
  return function getSettings(defaultSettings) {
    return settingsRepository.get() ?? defaultSettings
  }
}

export function createSaveSettings({ settingsRepository }) {
  return function saveSettings(settings) {
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      throw new Error('La configuración debe ser un objeto')
    }
    return settingsRepository.save(settings)
  }
}
