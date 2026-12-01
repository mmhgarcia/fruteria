import { describe, expect, it, vi } from 'vitest'
import { createConfirmSale } from '../src/features/checkout/application/use-cases/confirmSale'

describe('confirmSale use case', () => {
  it('builds the sale snapshot and delegates atomic persistence to its port', async () => {
    const repositoryResult = {
      saleId: 42,
      faltantes: [{ id: 2, faltante: 1 }],
      alertas: [{ id: 1, estado: 'agotado' }],
    }
    const salesRepository = {
      confirmSale: vi.fn().mockResolvedValue(repositoryResult),
    }
    const confirmSale = createConfirmSale({ salesRepository })
    const cart = [
      {
        id: 1,
        name: 'Manzana',
        icon: '🍎',
        um: 'kg',
        price: 2,
        qty: 1.5,
        totalUSD: 3,
      },
    ]
    const paymentData = {
      pagomovilRef: '123',
      pagomovilBanco: 'Banco',
      pagomovilMonto: 10,
      efectivoBS: 5,
      puntoCard: '123456',
      puntoBanco: 'Otro banco',
      puntoMonto: 20,
      divisaUSD: 1,
      totalPagado: 71.5,
      vuelto: 0,
    }

    const result = await confirmSale({
      cart,
      tasa: 36.5,
      paymentData,
    })

    const [{ sale, items }] = salesRepository.confirmSale.mock.calls[0]
    expect(sale).toMatchObject({
      tasa: 36.5,
      totalUSD: 3,
      totalBS: 109.5,
      pagomovilRef: '123',
      pagomovilBanco: 'Banco',
      pagomovilMonto: 10,
      efectivoBS: 5,
      puntoCard: '123456',
      puntoBanco: 'Otro banco',
      puntoMonto: 20,
      divisaUSD: 1,
      totalPagado: 71.5,
      vuelto: 0,
      items: [{ ...cart[0], ramo: '' }],
    })
    expect(Number.isNaN(Date.parse(sale.date))).toBe(false)
    expect(items).toEqual([{ id: 1, name: 'Manzana', qty: 1.5 }])
    expect(result).toEqual({
      sale: { ...sale, id: 42 },
      saleId: 42,
      faltantes: repositoryResult.faltantes,
      alertas: repositoryResult.alertas,
    })
  })

  it('propagates persistence errors so the caller can keep the cart intact', async () => {
    const error = new Error('IndexedDB failed')
    const confirmSale = createConfirmSale({
      salesRepository: { confirmSale: vi.fn().mockRejectedValue(error) },
    })

    await expect(
      confirmSale({
        cart: [],
        tasa: 36.5,
        paymentData: {},
      })
    ).rejects.toBe(error)
  })
})
