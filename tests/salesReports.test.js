import { describe, expect, it } from 'vitest'
import {
  calculateBestSellingProducts,
  calculateDailyTickets,
  calculateDashboardSales,
  calculateSalesSummary,
} from '../src/features/reports/domain/salesReports'

const sales = [
  {
    date: '2026-12-01T10:00:00.000Z',
    tasa: 36.5,
    totalUSD: 10,
    totalBS: 365,
    divisaUSD: 2,
    efectivoBS: 10,
    pagomovilMonto: 20,
    puntoMonto: 0,
    items: [
      { id: 1, name: 'Manzana', icon: '🍎', um: 'kg', qty: 2, totalUSD: 6 },
      { id: 2, name: 'Piña', icon: '🍍', um: 'unidad', qty: 1, totalUSD: 4 },
    ],
  },
  {
    date: '2026-12-01T08:00:00.000Z',
    tasa: 37,
    totalUSD: 5,
    totalBS: 185,
    divisaUSD: 0,
    efectivoBS: 185,
    pagomovilMonto: 0,
    puntoMonto: 0,
    items: [
      { id: 1, name: 'Manzana', icon: '🍎', um: 'kg', qty: 1, totalUSD: 5 },
    ],
  },
]

describe('sales report domain calculations', () => {
  it('calculates the sales summary, payment methods, and product totals', () => {
    const report = calculateSalesSummary(sales)

    expect(report).toMatchObject({
      totalVentas: 2,
      totalUSD: 15,
      totalBS: 550,
      ticketPromedio: 7.5,
      metodos: [
        { metodo: 'Efectivo $', usd: 2, bs: 0 },
        { metodo: 'Efectivo Bs', usd: 0, bs: 195 },
        { metodo: 'Pago Móvil', usd: 0, bs: 20 },
      ],
      productos: [
        { nombre: 'Manzana', cant: 3, totalUSD: 11, totalBS: 404 },
        { nombre: 'Piña', cant: 1, totalUSD: 4, totalBS: 146 },
      ],
    })
  })

  it('ranks products by quantity and then revenue', () => {
    const report = calculateBestSellingProducts(sales)

    expect(report.totalProductos).toBe(2)
    expect(report.totalUnidades).toBe(4)
    expect(report.totalIngresos).toBe(15)
    expect(report.top1.nombre).toBe('Manzana')
    expect(report.ranking[0]).toMatchObject({
      nombre: 'Manzana',
      cant: 3,
      totalUSD: 11,
      totalBS: 404,
      operaciones: 2,
    })
  })

  it('sorts daily tickets without mutating input and totals stored sale amounts', () => {
    const originalDates = sales.map((sale) => sale.date)
    const report = calculateDailyTickets(sales)

    expect(report.sales.map((sale) => sale.date)).toEqual([...originalDates].sort())
    expect(sales.map((sale) => sale.date)).toEqual(originalDates)
    expect(report.totalUSD).toBe(15)
    expect(report.totalBS).toBe(550)
  })

  it('produces dashboard metrics and top products by revenue', () => {
    const report = calculateDashboardSales(sales)

    expect(report.kpis).toEqual({
      ventasUSD: 15,
      ventasBS: 550,
      tickets: 2,
      ticketPromedio: 7.5,
    })
    expect(report.top[0]).toMatchObject({ name: 'Manzana', totalUSD: 11, qty: 3 })
  })

  it('returns empty, zero-valued reports when there are no sales', () => {
    expect(calculateSalesSummary([])).toMatchObject({
      totalVentas: 0,
      totalUSD: 0,
      totalBS: 0,
      ticketPromedio: 0,
      metodos: [],
      productos: [],
    })
    expect(calculateBestSellingProducts([])).toMatchObject({
      ranking: [],
      totalProductos: 0,
      totalUnidades: 0,
      totalIngresos: 0,
      top1: undefined,
    })
  })
})
