import { describe, expect, it, vi } from 'vitest'
import { createReportsFeature } from '../src/features/reports'
import {
  createGetBestSellingReport,
  createGetDailyTicketsReport,
  createGetDashboardSalesReport,
  createGetSalesSummaryReport,
} from '../src/features/reports/application/use-cases/getSalesReports'

describe('sales report use cases', () => {
  it('assembles report use cases behind the feature API and injected repository', async () => {
    const sale = { totalUSD: 4, totalBS: 146, items: [] }
    const reportsRepository = { getByDateRange: vi.fn().mockResolvedValue([sale]) }
    const reports = createReportsFeature({ reportsRepository })

    await expect(reports.getSalesSummaryReport({
      start: new Date('2026-12-01T00:00:00'),
      end: new Date('2026-12-01T23:59:59'),
    })).resolves.toMatchObject({ totalVentas: 1, totalUSD: 4, totalBS: 146 })
  })

  it('queries the repository and returns a calculated sales summary', async () => {
    const sales = [{ totalUSD: 4, totalBS: 146, items: [] }]
    const reportsRepository = { getByDateRange: vi.fn().mockResolvedValue(sales) }
    const getReport = createGetSalesSummaryReport({ reportsRepository })
    const start = new Date('2026-12-01T00:00:00')
    const end = new Date('2026-12-01T23:59:59')

    await expect(getReport({ start, end })).resolves.toMatchObject({
      totalVentas: 1,
      totalUSD: 4,
      totalBS: 146,
    })
    expect(reportsRepository.getByDateRange).toHaveBeenCalledWith(start, end)
  })

  it('exposes use cases for ranking, daily tickets, and dashboard report data', async () => {
    const sale = {
      date: '2026-12-01T12:00:00.000Z',
      totalUSD: 3,
      totalBS: 109.5,
      items: [{ id: 1, name: 'Manzana', qty: 1, totalUSD: 3 }],
    }
    const reportsRepository = { getByDateRange: vi.fn().mockResolvedValue([sale]) }
    const start = new Date('2026-12-01T00:00:00')
    const end = new Date('2026-12-01T23:59:59')

    await expect(createGetBestSellingReport({ reportsRepository })({ start, end }))
      .resolves.toMatchObject({ totalProductos: 1, top1: { nombre: 'Manzana' } })
    await expect(createGetDailyTicketsReport({ reportsRepository })({ start, end }))
      .resolves.toMatchObject({ sales: [sale], totalUSD: 3, totalBS: 109.5 })
    await expect(createGetDashboardSalesReport({ reportsRepository })({ start, end }))
      .resolves.toMatchObject({
        kpis: { ventasUSD: 3, tickets: 1 },
        top: [{ name: 'Manzana' }],
      })
  })

  it('rejects invalid date ranges before querying storage', async () => {
    const reportsRepository = { getByDateRange: vi.fn() }
    const getReport = createGetSalesSummaryReport({ reportsRepository })

    await expect(getReport({ start: new Date(Number.NaN), end: new Date() }))
      .rejects.toThrow(/Fecha inicial/)
    await expect(getReport({
      start: new Date('2026-12-02T00:00:00'),
      end: new Date('2026-12-01T00:00:00'),
    })).rejects.toThrow(/anterior/)
    expect(reportsRepository.getByDateRange).not.toHaveBeenCalled()
  })
})
