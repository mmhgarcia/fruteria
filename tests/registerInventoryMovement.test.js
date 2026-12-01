import { describe, expect, it, vi } from 'vitest'
import { createRegisterInventoryMovement } from '../src/features/inventory/application/use-cases/registerInventoryMovement'
import { MOVEMENT_TYPES } from '../src/features/inventory/domain/stockPolicy'

describe('registerInventoryMovement use case', () => {
  it('loads the valuation policy for a costed entry and delegates the command', async () => {
    const inventoryRepository = {
      registerMovement: vi.fn().mockResolvedValue({ product: { stock: 3 }, movement: { id: 1 } }),
    }
    const settingsRepository = {
      getValuationMethod: vi.fn().mockReturnValue('LAST_COST'),
    }
    const register = createRegisterInventoryMovement({ inventoryRepository, settingsRepository })

    const result = await register({
      productId: 7,
      tipo: MOVEMENT_TYPES.ENTRADA,
      cantidad: '3',
      motivo: 'Compra',
      costoTotal: 5,
    })

    expect(settingsRepository.getValuationMethod).toHaveBeenCalledOnce()
    expect(inventoryRepository.registerMovement).toHaveBeenCalledWith({
      productId: 7,
      tipo: MOVEMENT_TYPES.ENTRADA,
      cantidad: 3,
      motivo: 'Compra',
      costoUnitario: 5 / 3,
      ref: null,
      valuationMethod: 'LAST_COST',
    })
    expect(result).toEqual({ product: { stock: 3 }, movement: { id: 1 } })
  })

  it('does not read valuation settings for an adjustment', async () => {
    const inventoryRepository = { registerMovement: vi.fn().mockResolvedValue({}) }
    const settingsRepository = { getValuationMethod: vi.fn() }
    const register = createRegisterInventoryMovement({ inventoryRepository, settingsRepository })

    await register({ productId: 7, tipo: MOVEMENT_TYPES.AJUSTE, cantidad: -1 })

    expect(settingsRepository.getValuationMethod).not.toHaveBeenCalled()
    expect(inventoryRepository.registerMovement).toHaveBeenCalledWith({
      productId: 7,
      tipo: MOVEMENT_TYPES.AJUSTE,
      cantidad: -1,
      motivo: '',
      costoUnitario: null,
      ref: null,
      valuationMethod: null,
    })
  })

  it('rejects invalid total purchase costs before persistence', async () => {
    const inventoryRepository = { registerMovement: vi.fn() }
    const settingsRepository = { getValuationMethod: vi.fn() }
    const register = createRegisterInventoryMovement({ inventoryRepository, settingsRepository })

    await expect(register({
      productId: 7,
      tipo: MOVEMENT_TYPES.ENTRADA,
      cantidad: 3,
      costoTotal: -1,
    })).rejects.toThrow(/costo total/)

    expect(inventoryRepository.registerMovement).not.toHaveBeenCalled()
    expect(settingsRepository.getValuationMethod).not.toHaveBeenCalled()
  })
})
