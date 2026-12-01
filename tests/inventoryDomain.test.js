import { describe, expect, it } from 'vitest'
import { calcularCambioStockVenta, clasificarStock } from '../src/features/inventory/domain/stockPolicy'

describe('inventory domain stock policy', () => {
  it('classifies stock with the configured thresholds', () => {
    expect(clasificarStock({ stock: 5, stockMin: 2, puntoPedido: 4 })).toBe('ok')
    expect(clasificarStock({ stock: 3, stockMin: 2, puntoPedido: 4 })).toBe('pedir')
    expect(clasificarStock({ stock: 2, stockMin: 2, puntoPedido: 4 })).toBe('reponer')
    expect(clasificarStock({ stock: 0, stockMin: 2, puntoPedido: 4 })).toBe('agotado')
    expect(clasificarStock({ stock: null })).toBe('sin_definir')
  })

  it('calculates the sale stock change and threshold alert', () => {
    expect(
      calcularCambioStockVenta(
        { id: 1, name: 'Manzana', stock: 3, stockMin: 2, puntoPedido: 4 },
        { id: 1, name: 'Manzana', qty: 3 }
      )
    ).toEqual({
      stockActual: 3,
      aplicar: 3,
      faltante: 0,
      stockNuevo: 0,
      alerta: {
        id: 1,
        name: 'Manzana',
        icon: '',
        um: '',
        stockAnterior: 3,
        stockNuevo: 0,
        stockMin: 2,
        estado: 'agotado',
      },
    })
  })
})
