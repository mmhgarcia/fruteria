import { VALUATION_LABELS } from './inventoryMovement'

/**
 * @param {{
 *   products: object[],
 *   ramoId?: string,
 *   method: string,
 *   generatedAt: string
 * }} input
 */
export function calculateInventoryValuation({ products, ramoId, method, generatedAt }) {
  const methodLabel = VALUATION_LABELS[method]?.label ?? method
  const inScope = products.filter((product) => {
    if (typeof product.stock !== 'number' || product.stock <= 0) return false
    if (ramoId && product.ramo && product.ramo !== ramoId) return false
    return true
  })

  const groups = new Map()
  let totalGeneral = 0
  let sinCostoCount = 0

  for (const product of inScope) {
    const tieneCosto = typeof product.costoPromedio === 'number'
    if (!tieneCosto) sinCostoCount++
    const costoUnitario = tieneCosto ? product.costoPromedio : 0
    const valor = product.stock * costoUnitario
    const categoryName = product.group && String(product.group).trim()
      ? String(product.group)
      : 'Sin categoría'

    if (!groups.has(categoryName)) {
      groups.set(categoryName, { name: categoryName, items: [], subtotal: 0 })
    }
    const category = groups.get(categoryName)
    category.items.push({
      id: product.id,
      name: product.name,
      icon: product.icon || '',
      stock: product.stock,
      um: product.um || '',
      costoUnitario,
      valor,
      tieneCosto,
    })
    category.subtotal += valor
    totalGeneral += valor
  }

  const categories = Array.from(groups.values())
    .sort((a, b) => a.name.localeCompare(b.name))

  return {
    method,
    methodLabel,
    generatedAt,
    categories,
    totalGeneral,
    sinCostoCount,
    totalProductos: inScope.length,
    totalItems: inScope.length,
  }
}
