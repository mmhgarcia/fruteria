// filepath: src/utils/stockAlerts.js
// Cómputo de alertas de stock (semáforo) para mostrar en el Header y las cards.
// Estados (de mayor a menor stock):
//   - 'ok'         VERDE   (disponibilidad)   stock > punto de pedido
//   - 'pedir'      ÁMBAR   (advertencia)      stockMínimo < stock <= puntoPedido
//   - 'reponer'    NARANJA (reponer)          0 < stock <= stockMínimo
//   - 'agotado'    ROJO    (agotado)          stock === 0
//   - 'sin_definir' GRIS   (sin definir)      stock === null
//
// Los umbrales se normalizan con max/min para que el pedido de ingreso
// (mínimo / punto de pedido) no rompa el semáforo.

import { clasificarStock } from '../domain/inventory/stockPolicy'
export { clasificarStock }

/**
 * @typedef {Object} StockAlertSummary
 * @property {number} agotados   Cantidad de productos con stock === 0.
 * @property {number} pedidos    Cantidad de productos con 0 < stock < stockMin.
 * @property {number} sinDefinir Cantidad de productos con stock === null.
 * @property {number} total      Total de productos evaluados.
 * @property {Array} items       Productos con alerta (agotado o pedir).
 */

/**
 * @param {Array} products Lista de productos (típicamente de getProducts()).
 * @param {string} [ramoId] Si se indica, filtra a ese ramo.
 * @returns {StockAlertSummary}
 */
export function computeStockAlerts(products, ramoId) {
  const list = ramoId
    ? products.filter((p) => !p.ramo || p.ramo === ramoId)
    : products

  let agotados = 0
  let pedidos = 0
  let sinDefinir = 0
  const items = []

  for (const p of list) {
    const cls = clasificarStock(p)
    if (cls === 'agotado') {
      agotados += 1
      items.push({ product: p, severity: 'agotado' })
    } else if (cls === 'pedir' || cls === 'reponer') {
      pedidos += 1
      items.push({ product: p, severity: cls })
    } else if (cls === 'sin_definir') {
      sinDefinir += 1
    }
  }

  return { agotados, pedidos, sinDefinir, total: list.length, items }
}