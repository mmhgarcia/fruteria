import { describe, expect, it, vi } from 'vitest'
import {
  createDeductStockForSale,
  createGetProductInventoryMovements,
  createGetRecentInventoryMovements,
} from '../src/features/inventory/application/use-cases/getInventoryMovements'

describe('inventory movement query and compatibility use cases', () => {
  it('delegates recent and per-product history queries', async () => {
    const inventoryRepository = {
      getRecentMovements: vi.fn().mockResolvedValue([{ id: 1 }]),
      getMovementsByProduct: vi.fn().mockResolvedValue([{ id: 2 }]),
    }

    await expect(createGetRecentInventoryMovements({ inventoryRepository })(0))
      .resolves.toEqual([{ id: 1 }])
    await expect(createGetProductInventoryMovements({ inventoryRepository })(8, { limit: 5 }))
      .resolves.toEqual([{ id: 2 }])
    expect(inventoryRepository.getRecentMovements).toHaveBeenCalledWith(0)
    expect(inventoryRepository.getMovementsByProduct).toHaveBeenCalledWith(8, { limit: 5 })
  })

  it('validates stock deductions before calling the repository', async () => {
    const inventoryRepository = {
      deductStockForSale: vi.fn().mockResolvedValue({ descontados: [], faltantes: [], alertas: [] }),
    }
    const deduct = createDeductStockForSale({ inventoryRepository })

    await expect(deduct([])).resolves.toEqual({ descontados: [], faltantes: [], alertas: [] })
    await expect(deduct([{ qty: 1 }])).rejects.toThrow(/id/)
    await expect(deduct([{ id: 1, qty: 0 }])).rejects.toThrow(/cantidad/)
    expect(inventoryRepository.deductStockForSale).toHaveBeenCalledOnce()
  })
})
