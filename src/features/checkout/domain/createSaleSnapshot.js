import { calculateCartTotals } from './calculateCartTotals'

/**
 * @param {{
 *   cart: Array<object>,
 *   tasa: number,
 *   paymentData: object,
 *   date?: Date
 * }} input
 */
export function createSaleSnapshot({ cart, tasa, paymentData, date = new Date() }) {
  const totals = calculateCartTotals(cart, tasa)
  const sale = {
    date: date.toISOString(),
    tasa,
    totalUSD: totals.totalUSD,
    totalBS: totals.totalBS,
    pagomovilRef: paymentData.pagomovilRef || '',
    pagomovilBanco: paymentData.pagomovilBanco || '',
    pagomovilMonto: paymentData.pagomovilMonto || 0,
    efectivoBS: paymentData.efectivoBS || 0,
    puntoCard: paymentData.puntoCard || '',
    puntoBanco: paymentData.puntoBanco || '',
    puntoMonto: paymentData.puntoMonto || 0,
    divisaUSD: paymentData.divisaUSD || 0,
    totalPagado: paymentData.totalPagado || 0,
    vuelto: paymentData.vuelto || 0,
    items: cart.map((item) => ({
      id: item.id,
      name: item.name,
      icon: item.icon,
      um: item.um,
      price: item.price,
      ramo: item.ramo || '',
      qty: item.qty,
      totalUSD: item.totalUSD,
    })),
  }

  const stockItems = cart.map((item) => ({
    id: item.id,
    name: item.name,
    qty: item.qty,
  }))

  return { sale, stockItems }
}
