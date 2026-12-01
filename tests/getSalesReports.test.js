import { describe, expect, it, vi } from 'vitest'
import {
  createGetBestSellingReport,
  createGetDailyTicketsReport,
  createGetDashboardSalesReport,
  createGetSalesSummaryReport,
} from '../src/application/use-cases/getSalesReports'

describe('sales report use cases', () => {
  it('queries the repository and returns a calculated sales summary', async () => {
    const sales = [{ totalUSD: 4, totalBS: 146, items: [] }]
    const salesRepository = { getByDateRange: vi.fn().mockResolvedValue(sales) }
    const getReport = createGetSalesSummaryReport({ salesRepository })
    const start = new Date('2026-12-01T00:00:00')
    const end = new Date('2026-12-01T23:59:59')

    await expect(getReport({ start, end })).resolves.toMatchObject({
      totalVentas: 1,
      totalUSD: 4,
      totalBS: 146,
    })
    expect(salesRepository.getByDateRange).toHaveBeenCalledWith(start, end)
  })

  it('exposes use cases for ranking, daily tickets, and dashboard report data', async () => {
    const sale = {
      date: '2026-12-01T12:00:00.000Z',
      totalUSD: 3,
      totalBS: 109.5,
      items: [{ id: 1, name: 'Manzana', qty: 1, totalUSD: 3 }],
    }
    const salesRepository = { getByDateRange: vi.fn().mockResolvedValue([sale]) }
    const start = new Date('2026-12-01T00:00:00')
    const end = new Date('2026-12-01T23:59:59')

    await expect(createGetBestSellingReport({ salesRepository })({ start, end }))
      .resolves.toMatchObject({ totalProductos: 1, top1: { nombre: 'Manzana' } })
    await expect(createGetDailyTicketsReport({ salesRepository })({ start, end }))
      .resolves.toMatchObject({ sales: [sale], totalUSD: 3, totalBS: 109.5 })
    await expect(createGetDashboardSalesReport({ salesRepository })({ start, end }))
      .resolves.toMatchObject({
        kpis: { ventasUSD: 3, tickets: 1 },
        top: [{ name: 'Manzana' }],
      })
  })

  it('rejects invalid date ranges before querying storage', async () => {
    const salesRepository = { getByDateRange: vi.fn() }
    const getReport = createGetSalesSummaryReport({ salesRepository })

    await expect(getReport({ start: new Date(Number.NaN), end: new Date() }))
      .rejects.toThrow(/Fecha inicial/)
    await expect(getReport({
      start: new Date('2026-12-02T00:00:00'),
      end: new Date('2026-12-01T00:00:00'),
    })).rejects.toThrow(/anterior/)
    expect(salesRepository.getByDateRange).not.toHaveBeenCalled()
  })
})
