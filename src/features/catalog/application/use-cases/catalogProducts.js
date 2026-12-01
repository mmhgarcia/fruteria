import { normalizeCatalogProduct } from '../../domain/catalogProduct'

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createGetCatalogProducts({ catalogRepository }) {
  return async function getCatalogProducts({ ramoId } = {}) {
    const products = await catalogRepository.getProducts()
    if (!ramoId) return products
    return products.filter((product) => product.ramo === ramoId)
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createSaveCatalogProduct({ catalogRepository }) {
  return async function saveCatalogProduct({ product, editingId = null }) {
    const normalized = normalizeCatalogProduct(product)

    if (editingId != null) {
      await catalogRepository.updateProduct({ ...normalized, id: editingId })
      return editingId
    }
    return catalogRepository.addProduct(normalized)
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createDeleteCatalogProduct({ catalogRepository }) {
  return async function deleteCatalogProduct(id) {
    if (id == null) throw new Error('ID de producto inválido')
    return catalogRepository.deleteProduct(id)
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createSeedCatalogProducts({ catalogRepository }) {
  return async function seedCatalogProducts(defaultProducts) {
    return catalogRepository.seedProducts(defaultProducts)
  }
}
