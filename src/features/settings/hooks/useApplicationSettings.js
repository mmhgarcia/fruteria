import { useState } from 'react'

export function useApplicationSettings(settingsUseCases, defaultSettings) {
  const [settings, setSettings] = useState(() => settingsUseCases.getSettings(defaultSettings))

  const saveSettings = (value) => {
    const nextSettings = typeof value === 'function' ? value(settings) : value
    const savedSettings = settingsUseCases.saveSettings(nextSettings)
    setSettings(savedSettings)
    return savedSettings
  }

  return [settings, saveSettings]
}
