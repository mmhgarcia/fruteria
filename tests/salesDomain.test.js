import { describe, expect, it } from 'vitest'
import { createSaleSnapshot } from '../src/features/checkout/domain/createSaleSnapshot'

describe('createSaleSnapshot', () => {
  it('creates a sale using cart totals, mixed-payment details and stock items', () => {
    const cart = [
      {
        id: 1,
        name: 'Manzana',
        icon: '🍎',
        um: 'kg',
        price: 2,
        ramo: 'fruteria',
        qty: 1.5,
        totalUSD: 3,
      },
    ]

    const result = createSaleSnapshot({
      cart,
      tasa: 36.5,
      paymentData: { pagomovilMonto: 10, efectivoBS: 5, totalPagado: 15 },
      date: new Date('2026-11-30T12:00:00.000Z'),
    })

    expect(result).toEqual({
      sale: {
        date: '2026-11-30T12:00:00.000Z',
        tasa: 36.5,
        totalUSD: 3,
        totalBS: 109.5,
        pagomovilRef: '',
        pagomovilBanco: '',
        pagomovilMonto: 10,
        efectivoBS: 5,
        puntoCard: '',
        puntoBanco: '',
        puntoMonto: 0,
        divisaUSD: 0,
        totalPagado: 15,
        vuelto: 0,
        items: [{ ...cart[0] }],
      },
      stockItems: [{ id: 1, name: 'Manzana', qty: 1.5 }],
    })
  })
})
