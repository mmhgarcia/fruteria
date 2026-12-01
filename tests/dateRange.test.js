import { afterEach, describe, expect, it, vi } from 'vitest'
import { calcularRango } from '../src/features/reports/domain/dateRange'

describe('calcularRango', () => {
  afterEach(() => vi.useRealTimers())

  it('returns yesterday as both endpoints for the Ayer preset', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 1, 12, 0, 0))

    expect(calcularRango('Ayer')).toEqual({
      desde: '2026-11-30',
      hasta: '2026-11-30',
    })
  })
})
