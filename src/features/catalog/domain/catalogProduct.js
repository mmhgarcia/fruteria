function normalizeNullableNumber(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

export function normalizeCatalogProduct(product) {
  if (typeof product?.name !== 'string' || !product.name.trim()) {
    throw new Error('El nombre del producto es obligatorio')
  }
  if (!product.ramo) throw new Error('Debe seleccionar un Ramo Comercial')
  if (!['kg', 'unidad'].includes(product.um)) throw new Error('Unidad de medida inválida')

  const price = Number(product.price)
  if (!Number.isFinite(price) || price < 0) throw new Error('Precio inválido')

  return {
    ...product,
    name: product.name.trim(),
    price,
    stockMin: normalizeNullableNumber(product.stockMin),
    puntoPedido: normalizeNullableNumber(product.puntoPedido),
  }
}
