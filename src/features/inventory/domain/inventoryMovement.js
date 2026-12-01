import { MOVEMENT_TYPES } from './stockPolicy'

export const VALUATION_METHODS = Object.freeze({
  WEIGHTED_AVG: 'WEIGHTED_AVG',
  LAST_COST: 'LAST_COST',
  MAX_LAST_AVG: 'MAX_LAST_AVG',
})

export const VALUATION_LABELS = Object.freeze({
  WEIGHTED_AVG: { label: 'Promedio Ponderado', short: 'Costo prom.', hint: 'Suaviza las variaciones de precio (estándar contable).' },
  LAST_COST: { label: 'Último costo', short: 'Último costo', hint: 'Refleja el precio de la compra más reciente.' },
  MAX_LAST_AVG: { label: 'El más alto (último vs promedio)', short: 'Costo máx.', hint: 'Conservador: nunca acepta un costo inferior al anterior.' },
})

export function calcularCostoUnitario(costoTotal, cantidad) {
  if (!Number.isFinite(costoTotal) || costoTotal < 0) {
    throw new Error('El costo total de la compra debe ser un número válido y no negativo')
  }
  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    throw new Error('La cantidad debe ser mayor a 0 para calcular el costo unitario')
  }
  return costoTotal / cantidad
}

export function calcularCostoEntrada(costoAnterior, stockPrevio, cantidadEntrada, costoUnitario, method) {
  const stockFinal = stockPrevio + cantidadEntrada
  if (stockFinal <= 0) return costoUnitario

  if (method === VALUATION_METHODS.LAST_COST) {
    return costoUnitario
  }

  const promedioPonderado = (stockPrevio > 0 && typeof costoAnterior === 'number')
    ? ((costoAnterior * stockPrevio) + (costoUnitario * cantidadEntrada)) / stockFinal
    : costoUnitario

  if (method === VALUATION_METHODS.MAX_LAST_AVG) {
    return Math.max(costoUnitario, promedioPonderado)
  }

  return promedioPonderado
}

function nextStock(stockActual, tipo, cantidad) {
  const base = typeof stockActual === 'number' ? stockActual : 0
  if (tipo === MOVEMENT_TYPES.ENTRADA) return base + cantidad
  if (tipo === MOVEMENT_TYPES.MERMA) return Math.max(0, base - cantidad)
  if (tipo === MOVEMENT_TYPES.AJUSTE) return Math.max(0, base + cantidad)
  if (tipo === MOVEMENT_TYPES.VENTA) return Math.max(0, base - cantidad)
  return base
}

/**
 * @param {{
 *   product: object,
 *   productId: number,
 *   tipo: string,
 *   cantidad: number,
 *   motivo: string,
 *   costoUnitario: number|null,
 *   ref: object|null,
 *   valuationMethod: string,
 *   timestamp: string
 * }} input
 */
export function createInventoryMovement({
  product,
  productId,
  tipo,
  cantidad,
  motivo,
  costoUnitario,
  ref,
  valuationMethod,
  timestamp,
}) {
  const stockAnterior = typeof product.stock === 'number' ? product.stock : 0
  const stockNuevo = nextStock(product.stock, tipo, cantidad)
  let costoPromedio = product.costoPromedio ?? null

  if (tipo === MOVEMENT_TYPES.ENTRADA && typeof costoUnitario === 'number' && costoUnitario >= 0) {
    costoPromedio = calcularCostoEntrada(
      product.costoPromedio,
      stockAnterior,
      cantidad,
      costoUnitario,
      valuationMethod
    )
  }

  return {
    product: { ...product, stock: stockNuevo, costoPromedio },
    movement: {
      productId,
      tipo,
      cantidad,
      stockAnterior,
      stockNuevo,
      motivo,
      costoUnitario: tipo === MOVEMENT_TYPES.ENTRADA ? costoUnitario : null,
      ref,
      timestamp,
    },
  }
}
