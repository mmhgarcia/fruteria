import { createLocalStorageSettingsRepository } from './adapters/storage/localStorage/settingsRepository'
import { createGetSettings, createSaveSettings } from './application/use-cases/manageSettings'

export function createSettingsFeature({
  settingsRepository = createLocalStorageSettingsRepository(),
} = {}) {
  return Object.freeze({
    getSettings: createGetSettings({ settingsRepository }),
    saveSettings: createSaveSettings({ settingsRepository }),
  })
}
