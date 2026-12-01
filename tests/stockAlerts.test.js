import { describe, expect, it } from 'vitest'
import { calculateStockAlerts } from '../src/domain/inventory/stockPolicy'

describe('calculateStockAlerts', () => {
  it('classifies products and scopes by ramo, keeping unassigned products visible', () => {
    const products = [
      { id: 1, ramo: 'fruteria', stock: 0 },
      { id: 2, ramo: 'fruteria', stock: 2, stockMin: 3 },
      { id: 3, ramo: 'charcuteria', stock: 0 },
      { id: 4, stock: null },
    ]

    expect(calculateStockAlerts(products, 'fruteria')).toEqual({
      agotados: 1,
      pedidos: 1,
      sinDefinir: 1,
      total: 3,
      items: [
        { product: products[0], severity: 'agotado' },
        { product: products[1], severity: 'reponer' },
      ],
    })
  })

  it('returns an empty summary for an empty inventory', () => {
    expect(calculateStockAlerts([])).toEqual({
      agotados: 0,
      pedidos: 0,
      sinDefinir: 0,
      total: 0,
      items: [],
    })
  })
})
