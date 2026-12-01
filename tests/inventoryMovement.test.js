import { describe, expect, it } from 'vitest'
import {
  calcularCostoUnitario,
  calcularCostoEntrada,
  createInventoryMovement,
  VALUATION_METHODS,
} from '../src/features/inventory/domain/inventoryMovement'
import { MOVEMENT_TYPES } from '../src/features/inventory/domain/stockPolicy'

describe('inventory movement domain', () => {
  it('derives unit cost from total purchase cost and received quantity', () => {
    expect(calcularCostoUnitario(5, 3)).toBeCloseTo(5 / 3)
  })

  it('applies an entry and recalculates weighted average cost', () => {
    const result = createInventoryMovement({
      product: { id: 1, stock: 4, costoPromedio: 2 },
      productId: 1,
      tipo: MOVEMENT_TYPES.ENTRADA,
      cantidad: 3,
      motivo: 'Compra',
      costoUnitario: 5,
      ref: null,
      valuationMethod: VALUATION_METHODS.WEIGHTED_AVG,
      timestamp: '2026-12-01T04:00:00.000Z',
    })

    expect(result.product.stock).toBe(7)
    expect(result.product.costoPromedio).toBeCloseTo(23 / 7)
    expect(result.movement).toMatchObject({
      productId: 1,
      tipo: 'entrada',
      cantidad: 3,
      stockAnterior: 4,
      stockNuevo: 7,
      costoUnitario: 5,
    })
  })

  it('applies a merma without allowing negative stock', () => {
    const result = createInventoryMovement({
      product: { id: 1, stock: 2, costoPromedio: 4 },
      productId: 1,
      tipo: MOVEMENT_TYPES.MERMA,
      cantidad: 5,
      motivo: 'Dañada',
      costoUnitario: null,
      ref: null,
      valuationMethod: null,
      timestamp: '2026-12-01T04:00:00.000Z',
    })

    expect(result.product).toMatchObject({ stock: 0, costoPromedio: 4 })
    expect(result.movement.stockNuevo).toBe(0)
    expect(result.movement.costoUnitario).toBeNull()
  })

  it('preserves the configured cost valuation policies', () => {
    expect(calcularCostoEntrada(2, 4, 3, 5, VALUATION_METHODS.LAST_COST)).toBe(5)
    expect(calcularCostoEntrada(2, 4, 3, 5, VALUATION_METHODS.MAX_LAST_AVG)).toBe(5)
    expect(calcularCostoEntrada(2, 4, 3, 5, VALUATION_METHODS.WEIGHTED_AVG)).toBeCloseTo(23 / 7)
  })
})
