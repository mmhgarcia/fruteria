import { useState } from 'react'
import { getApplicationSettings, saveApplicationSettings } from '../app/compositionRoot'

export function useApplicationSettings(defaultSettings) {
  const [settings, setSettings] = useState(() => getApplicationSettings(defaultSettings))

  const saveSettings = (value) => {
    const nextSettings = typeof value === 'function' ? value(settings) : value
    const savedSettings = saveApplicationSettings(nextSettings)
    setSettings(savedSettings)
    return savedSettings
  }

  return [settings, saveSettings]
}
