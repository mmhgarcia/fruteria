import { describe, expect, it, vi } from 'vitest'
import {
  normalizeActiveExchangeRate,
  normalizeExchangeRate,
} from '../src/features/exchange-rates/domain/exchangeRate'
import {
  createAddExchangeRate,
  createGetLatestExchangeRate,
  createSetActiveExchangeRate,
  createUpdateExchangeRate,
} from '../src/features/exchange-rates/application/use-cases/manageExchangeRates'
import { createExchangeRatesFeature } from '../src/features/exchange-rates'

describe('exchange rate domain and use cases', () => {
  it('normalizes valid rates and rejects invalid values or calendar dates', () => {
    expect(normalizeExchangeRate({ fecha_tasa: '2026-03-08', tasa: '36.5' })).toEqual({
      fecha_tasa: '2026-03-08',
      tasa: 36.5,
    })
    expect(() => normalizeExchangeRate({ fecha_tasa: '2026-02-30', tasa: 36.5 })).toThrow(/fecha/)
    expect(() => normalizeExchangeRate({ fecha_tasa: '2026-03-08', tasa: 0 })).toThrow(/mayor que cero/)
    expect(normalizeActiveExchangeRate('37.25')).toBe(37.25)
    expect(() => normalizeActiveExchangeRate(NaN)).toThrow(/mayor que cero/)
  })

  it('validates before persisting additions and updates', async () => {
    const exchangeRateRepository = {
      add: vi.fn().mockResolvedValue(1),
      update: vi.fn().mockResolvedValue(1),
    }
    const addRate = createAddExchangeRate({ exchangeRateRepository })
    const updateRate = createUpdateExchangeRate({ exchangeRateRepository })

    await expect(addRate({ fecha_tasa: '2026-03-08', tasa: '36.5' })).resolves.toBe(1)
    expect(exchangeRateRepository.add).toHaveBeenCalledWith({
      fecha_tasa: '2026-03-08',
      tasa: 36.5,
    })
    expect(() => addRate({ fecha_tasa: '2026-03-08', tasa: -1 })).toThrow()
    expect(() => updateRate(0, { fecha_tasa: '2026-03-08', tasa: 36.5 })).toThrow(/Identificador/)
    expect(exchangeRateRepository.update).not.toHaveBeenCalled()
  })

  it('returns the most recently inserted rate and validates active-rate updates', async () => {
    const exchangeRateRepository = {
      getAll: vi.fn().mockResolvedValue([{ id: 2, tasa: 37 }, { id: 1, tasa: 36 }]),
    }
    const activeExchangeRateRepository = { set: vi.fn((rate) => rate) }

    await expect(createGetLatestExchangeRate({ exchangeRateRepository })()).resolves.toBe(37)
    expect(createSetActiveExchangeRate({ activeExchangeRateRepository })('37.5')).toBe(37.5)
    expect(() => createSetActiveExchangeRate({ activeExchangeRateRepository })(0)).toThrow()
    expect(activeExchangeRateRepository.set).toHaveBeenCalledTimes(1)
  })

  it('assembles the feature API from injected repositories', async () => {
    const exchangeRateRepository = {
      getAll: vi.fn().mockResolvedValue([{ id: 2, tasa: 37 }]),
      add: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    }
    const activeExchangeRateRepository = {
      get: vi.fn().mockReturnValue(38),
      set: vi.fn((rate) => rate),
    }
    const feature = createExchangeRatesFeature({
      exchangeRateRepository,
      activeExchangeRateRepository,
    })

    await expect(feature.getLatestExchangeRate()).resolves.toBe(37)
    expect(feature.getActiveExchangeRate()).toBe(38)
    expect(feature.setActiveExchangeRate('39')).toBe(39)
  })
})
