import { describe, expect, it, vi } from 'vitest'
import { createGetInventoryOverview } from '../src/features/inventory/application/use-cases/getInventoryOverview'
import { createSetInventoryMinimumStock } from '../src/features/inventory/application/use-cases/setInventoryMinimumStock'

describe('inventory query and settings use cases', () => {
  it('combines products, recent movements, and valuation settings', async () => {
    const inventoryRepository = {
      getProducts: vi.fn().mockResolvedValue([{ id: 1 }]),
      getRecentMovements: vi.fn().mockResolvedValue([{ id: 2 }]),
    }
    const settingsRepository = { getValuationMethod: vi.fn().mockReturnValue('LAST_COST') }
    const getOverview = createGetInventoryOverview({ inventoryRepository, settingsRepository })

    await expect(getOverview({ movementLimit: 300 })).resolves.toEqual({
      products: [{ id: 1 }],
      recentMovements: [{ id: 2 }],
      valuationMethod: 'LAST_COST',
    })
    expect(inventoryRepository.getRecentMovements).toHaveBeenCalledWith(300)
  })

  it('validates stock minimum and delegates clearing it with null', async () => {
    const inventoryRepository = { setStockMinimum: vi.fn().mockResolvedValue({ id: 1, stockMin: null }) }
    const setMinimum = createSetInventoryMinimumStock({ inventoryRepository })

    await expect(setMinimum(1, null)).resolves.toEqual({ id: 1, stockMin: null })
    expect(() => setMinimum(1, -1)).toThrow(/stockMin/)
    expect(() => setMinimum(1, Number.NaN)).toThrow(/stockMin/)
    expect(inventoryRepository.setStockMinimum).toHaveBeenCalledOnce()
  })
})
