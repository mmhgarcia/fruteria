import { describe, expect, it, vi } from 'vitest'
import { createGetInventoryValuation } from '../src/features/inventory/application/use-cases/getInventoryValuation'
import { VALUATION_METHODS } from '../src/features/inventory/domain/inventoryMovement'

describe('getInventoryValuation use case', () => {
  it('uses supplied products and reads the active valuation method', async () => {
    const inventoryRepository = { getProducts: vi.fn() }
    const settingsRepository = {
      getValuationMethod: vi.fn().mockReturnValue(VALUATION_METHODS.LAST_COST),
    }
    const getValuation = createGetInventoryValuation({ inventoryRepository, settingsRepository })

    const report = await getValuation({
      products: [{ id: 1, name: 'Manzana', stock: 2, costoPromedio: 3, ramo: 'fruteria' }],
      ramoId: 'fruteria',
    })

    expect(report.method).toBe(VALUATION_METHODS.LAST_COST)
    expect(report.totalGeneral).toBe(6)
    expect(report.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(inventoryRepository.getProducts).not.toHaveBeenCalled()
    expect(settingsRepository.getValuationMethod).toHaveBeenCalledOnce()
  })

  it('loads products through the repository when none are supplied', async () => {
    const inventoryRepository = {
      getProducts: vi.fn().mockResolvedValue([{ id: 1, name: 'Manzana', stock: 1, costoPromedio: 4 }]),
    }
    const settingsRepository = {
      getValuationMethod: vi.fn().mockReturnValue(VALUATION_METHODS.WEIGHTED_AVG),
    }
    const getValuation = createGetInventoryValuation({ inventoryRepository, settingsRepository })

    const report = await getValuation()

    expect(inventoryRepository.getProducts).toHaveBeenCalledOnce()
    expect(report.totalGeneral).toBe(4)
  })
})
