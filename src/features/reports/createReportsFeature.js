import {
  createGetBestSellingReport,
  createGetDailyTicketsReport,
  createGetDashboardSalesReport,
  createGetSalesSummaryReport,
} from './application/use-cases/getSalesReports'

export function createReportsFeature({ reportsRepository }) {
  return Object.freeze({
    getSalesSummaryReport: createGetSalesSummaryReport({ reportsRepository }),
    getBestSellingReport: createGetBestSellingReport({ reportsRepository }),
    getDailyTicketsReport: createGetDailyTicketsReport({ reportsRepository }),
    getDashboardSalesReport: createGetDashboardSalesReport({ reportsRepository }),
  })
}
