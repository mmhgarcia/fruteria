import {
  getStoredSettings,
  saveStoredSettings,
} from '../../../../../shared/infrastructure/localStorage/settingsStorage'

export function createLocalStorageSettingsRepository() {
  return {
    get: getStoredSettings,
    save: saveStoredSettings,
  }
}
