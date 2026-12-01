import { describe, expect, it } from 'vitest'
import { calculateInventoryValuation } from '../src/features/inventory/domain/inventoryValuation'
import { VALUATION_LABELS, VALUATION_METHODS } from '../src/features/inventory/domain/inventoryMovement'

describe('calculateInventoryValuation', () => {
  const generatedAt = '2026-12-01T04:30:00.000Z'

  it('filters by ramo and positive stock, groups products, and counts missing costs', () => {
    const report = calculateInventoryValuation({
      products: [
        { id: 1, name: 'Manzana', stock: 2, costoPromedio: 3, group: 'Frutas', ramo: 'fruteria' },
        { id: 2, name: 'Limón', stock: 1, group: '', ramo: null },
        { id: 3, name: 'Papa', stock: 0, costoPromedio: 2, group: 'Verduras' },
        { id: 4, name: 'Yuca', stock: 3, costoPromedio: 4, group: 'Verduras', ramo: 'verduleria' },
      ],
      ramoId: 'fruteria',
      method: VALUATION_METHODS.WEIGHTED_AVG,
      generatedAt,
    })

    expect(report).toMatchObject({
      method: VALUATION_METHODS.WEIGHTED_AVG,
      methodLabel: VALUATION_LABELS.WEIGHTED_AVG.label,
      generatedAt,
      totalGeneral: 6,
      sinCostoCount: 1,
      totalProductos: 2,
      totalItems: 2,
    })
    expect(report.categories.map((category) => category.name)).toEqual(['Frutas', 'Sin categoría'])
    expect(report.categories[0].items[0]).toMatchObject({
      id: 1,
      costoUnitario: 3,
      valor: 6,
      tieneCosto: true,
    })
    expect(report.categories[1].items[0]).toMatchObject({
      id: 2,
      costoUnitario: 0,
      valor: 0,
      tieneCosto: false,
    })
  })

  it.each(Object.values(VALUATION_METHODS))('includes the configured valuation label for %s', (method) => {
    const report = calculateInventoryValuation({
      products: [{ id: 1, name: 'Manzana', stock: 2, costoPromedio: 3 }],
      method,
      generatedAt,
    })

    expect(report.methodLabel).toBe(VALUATION_LABELS[method].label)
    expect(report.totalGeneral).toBe(6)
  })

  it('returns an empty report when no products have positive stock', () => {
    const report = calculateInventoryValuation({
      products: [{ id: 1, name: 'Manzana', stock: 0, costoPromedio: 3 }],
      method: VALUATION_METHODS.WEIGHTED_AVG,
      generatedAt,
    })

    expect(report.categories).toEqual([])
    expect(report.totalGeneral).toBe(0)
    expect(report.totalProductos).toBe(0)
  })
})
