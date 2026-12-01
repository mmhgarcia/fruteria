import { describe, expect, it, vi } from 'vitest'
import { createGetSettings, createSaveSettings } from '../src/application/use-cases/manageSettings'

describe('settings use cases', () => {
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
})
