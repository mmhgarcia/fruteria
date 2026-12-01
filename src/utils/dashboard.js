// filepath: src/utils/dashboard.js
// Cómputo del dashboard: KPIs, alertas y top productos. La valoración del
// inventario llega calculada desde la capa de aplicación.

import { calculateStockAlerts } from '../features/inventory'
import {
  calculateDashboardSales,
  calculateTopProductsByRevenue,
} from '../features/reports/domain/salesReports'

/**
 * Agrega las ventas por producto y devuelve los N mejores por monto USD.
 * Mismo criterio de agregación que BestSellingProductsModal, pero ordenado
 * por ingresos (no por cantidad).
 *
 * @param {Array} sales  Ventas del período (de getSalesByDateRange()).
 * @param {number} [limit=5]
 * @returns {Array<{id, name, icon, um, qty, totalUSD}>}
 */
export function computeTopProducts(sales, limit = 5) {
  return calculateTopProductsByRevenue(sales, limit)
}

/**
 * Construye el objeto completo de datos del dashboard.
 *
 * @param {Array} products Lista de productos (de getProducts()).
 * @param {Array} sales    Ventas del día (de getSalesByDateRange()).
 * @param {string} [ramoId]
 * @param {object} inventoryValuation Valor del inventario calculado por aplicación.
 * @returns {{
 *   kpis: { ventasUSD: number, ventasBS: number, tickets: number, ticketPromedio: number },
 *   alerts: ReturnType<typeof calculateStockAlerts>,
 *   inventory: object,
 *   top: ReturnType<typeof computeTopProducts>,
 * }}
 */
export function getDashboardData(products, sales, ramoId, inventoryValuation) {
  const report = calculateDashboardSales(sales)

  return {
    kpis: report.kpis,
    alerts: calculateStockAlerts(products, ramoId),
    inventory: inventoryValuation,
    top: report.top,
  }
}