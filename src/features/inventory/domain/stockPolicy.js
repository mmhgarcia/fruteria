export const MOVEMENT_TYPES = Object.freeze({
  ENTRADA: 'entrada',
  MERMA: 'merma',
  AJUSTE: 'ajuste',
  VENTA: 'venta',
})

/**
 * @param {{ stock: number|null, stockMin?: number|null, puntoPedido?: number|null }} product
 */
export function clasificarStock(product) {
  if (product.stock == null) return 'sin_definir'
  if (product.stock === 0) return 'agotado'

  const min = typeof product.stockMin === 'number' && product.stockMin > 0 ? product.stockMin : null
  const pp = typeof product.puntoPedido === 'number' && product.puntoPedido > 0 ? product.puntoPedido : null

  if (min != null && pp != null) {
    const bajo = Math.min(min, pp)
    const alto = Math.max(min, pp)
    if (product.stock > alto) return 'ok'
    if (product.stock > bajo) return 'pedir'
    return 'reponer'
  }
  if (pp != null) {
    return product.stock > pp ? 'ok' : 'pedir'
  }
  if (min != null) {
    return product.stock > min ? 'ok' : 'reponer'
  }
  return 'ok'
}

export function calculateStockAlerts(products, ramoId) {
  const list = ramoId
    ? products.filter((product) => !product.ramo || product.ramo === ramoId)
    : products

  let agotados = 0
  let pedidos = 0
  let sinDefinir = 0
  const items = []

  for (const product of list) {
    const status = clasificarStock(product)
    if (status === 'agotado') {
      agotados += 1
      items.push({ product, severity: 'agotado' })
    } else if (status === 'pedir' || status === 'reponer') {
      pedidos += 1
      items.push({ product, severity: status })
    } else if (status === 'sin_definir') {
      sinDefinir += 1
    }
  }

  return { agotados, pedidos, sinDefinir, total: list.length, items }
}

/**
 * @param {object} product
 * @param {{ id: number, name?: string, qty: number }} item
 */
export function calcularCambioStockVenta(product, item) {
  const stockActual = typeof product.stock === 'number' ? product.stock : 0
  const solicitado = Number(item.qty) || 0
  const aplicar = Math.min(solicitado, stockActual)
  const faltante = solicitado - aplicar
  const stockNuevo = Math.max(0, stockActual - aplicar)
  const stockMin = product.stockMin ?? 0
  const puntoPedido = product.puntoPedido ?? 0
  const estadoPrevio = clasificarStock({ stock: stockActual, stockMin, puntoPedido })
  const estadoNuevo = clasificarStock({ stock: stockNuevo, stockMin, puntoPedido })
  const alerta = ['agotado', 'pedir', 'reponer'].includes(estadoNuevo) && estadoNuevo !== estadoPrevio
    ? {
        id: item.id,
        name: item.name,
        icon: product.icon || '',
        um: product.um || '',
        stockAnterior: stockActual,
        stockNuevo,
        stockMin,
        estado: estadoNuevo,
      }
    : null

  return { stockActual, aplicar, faltante, stockNuevo, alerta }
}
