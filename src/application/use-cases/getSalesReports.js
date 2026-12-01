import {
  calculateSalesSummary,
  calculateBestSellingProducts,
  calculateDailyTickets,
  calculateDashboardSales,
} from '../../domain/sales/salesReports'

function createSalesReportQuery({ salesRepository, calculate }) {
  return async function getReport({ start, end }) {
    if (!(start instanceof Date) || !Number.isFinite(start.getTime())) {
      throw new Error('Fecha inicial inválida')
    }
    if (!(end instanceof Date) || !Number.isFinite(end.getTime())) {
      throw new Error('Fecha final inválida')
    }
    if (start > end) throw new Error('La fecha inicial debe ser anterior a la fecha final')

    const sales = await salesRepository.getByDateRange(start, end)
    return calculate(sales)
  }
}

export function createGetSalesSummaryReport(dependencies) {
  return createSalesReportQuery({ ...dependencies, calculate: calculateSalesSummary })
}

export function createGetBestSellingReport(dependencies) {
  return createSalesReportQuery({ ...dependencies, calculate: calculateBestSellingProducts })
}

export function createGetDailyTicketsReport(dependencies) {
  return createSalesReportQuery({ ...dependencies, calculate: calculateDailyTickets })
}

export function createGetDashboardSalesReport(dependencies) {
  return createSalesReportQuery({ ...dependencies, calculate: calculateDashboardSales })
}
