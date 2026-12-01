export { createReportsFeature } from './createReportsFeature'
export { default as SalesReportModal } from './components/SalesReportModal'
export { default as BestSellingProductsModal } from './components/BestSellingProductsModal'
export { default as DailyTicketsModal } from './components/DailyTicketsModal'
export {
  calculateBestSellingProducts,
  calculateDailyTickets,
  calculateDashboardSales,
  calculateSalesSummary,
  calculateTopProductsByRevenue,
} from './domain/salesReports'
export { calcularRango, rangoAIntervalo } from './domain/dateRange'
