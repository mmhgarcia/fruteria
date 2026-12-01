import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createGetSettings,
  createSaveSettings,
} from '../src/features/settings/application/use-cases/manageSettings'
import { createSettingsFeature } from '../src/features/settings'
import { createLocalStorageSettingsRepository } from '../src/features/settings/adapters/storage/localStorage/settingsRepository'

describe('settings use cases', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads stored preferences or uses defaults', () => {
    const settingsRepository = { get: vi.fn().mockReturnValue(null) }
    const getSettings = createGetSettings({ settingsRepository })
    const defaults = { companyName: 'Frutería POS' }

    expect(getSettings(defaults)).toBe(defaults)
    settingsRepository.get.mockReturnValue({ companyName: 'Mi negocio' })
    expect(getSettings(defaults)).toEqual({ companyName: 'Mi negocio' })
  })

  it('persists object settings and rejects invalid values', () => {
    const settingsRepository = { save: vi.fn((settings) => settings) }
    const saveSettings = createSaveSettings({ settingsRepository })
    const settings = { companyName: 'Mi negocio' }

    expect(saveSettings(settings)).toBe(settings)
    expect(settingsRepository.save).toHaveBeenCalledWith(settings)
    expect(() => saveSettings(null)).toThrow(/objeto/)
    expect(() => saveSettings([])).toThrow(/objeto/)
  })

  it('assembles the settings API with an injected repository', () => {
    const settingsRepository = {
      get: vi.fn().mockReturnValue({ companyName: 'Mi negocio' }),
      save: vi.fn((settings) => settings),
    }
    const feature = createSettingsFeature({ settingsRepository })

    expect(feature.getSettings()).toEqual({ companyName: 'Mi negocio' })
    expect(feature.saveSettings({ bgColor: '#123456' })).toEqual({ bgColor: '#123456' })
  })

  it('preserves security and inventory fields when saving the shared settings document', () => {
    const values = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    })
    localStorage.setItem('fruteria-settings', JSON.stringify({
      companyName: 'Anterior',
      pin: 'sha256-hash',
      valuationMethod: 'LAST_COST',
    }))
    const repository = createLocalStorageSettingsRepository()

    expect(repository.save({ companyName: 'Nuevo' })).toEqual({
      companyName: 'Nuevo',
      pin: 'sha256-hash',
      valuationMethod: 'LAST_COST',
    })
    expect(JSON.parse(localStorage.getItem('fruteria-settings'))).toEqual({
      companyName: 'Nuevo',
      pin: 'sha256-hash',
      valuationMethod: 'LAST_COST',
    })
  })
})
