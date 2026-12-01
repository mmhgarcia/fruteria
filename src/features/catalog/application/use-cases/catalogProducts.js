function normalizeNullableNumber(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

export function createGetCatalogProducts({ catalogRepository }) {
  return async function getCatalogProducts({ ramoId } = {}) {
    const products = await catalogRepository.getProducts()
    if (!ramoId) return products
    return products.filter((product) => product.ramo === ramoId)
  }
}

export function createSaveCatalogProduct({ catalogRepository }) {
  return async function saveCatalogProduct({ product, editingId = null }) {
    if (!product?.name?.trim()) throw new Error('El nombre del producto es obligatorio')
    if (!product.ramo) throw new Error('Debe seleccionar un Ramo Comercial')
    if (!['kg', 'unidad'].includes(product.um)) throw new Error('Unidad de medida inválida')

    const price = Number(product.price)
    if (!Number.isFinite(price) || price < 0) throw new Error('Precio inválido')

    const normalized = {
      ...product,
      name: product.name.trim(),
      price,
      stockMin: normalizeNullableNumber(product.stockMin),
      puntoPedido: normalizeNullableNumber(product.puntoPedido),
    }

    if (editingId != null) {
      await catalogRepository.updateProduct({ ...normalized, id: editingId })
      return editingId
    }
    return catalogRepository.addProduct(normalized)
  }
}

export function createDeleteCatalogProduct({ catalogRepository }) {
  return async function deleteCatalogProduct(id) {
    if (id == null) throw new Error('ID de producto inválido')
    return catalogRepository.deleteProduct(id)
  }
}

export function createSeedCatalogProducts({ catalogRepository }) {
  return async function seedCatalogProducts(defaultProducts) {
    return catalogRepository.seedProducts(defaultProducts)
  }
}
