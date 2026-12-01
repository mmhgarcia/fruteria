import {
  normalizeCatalogCategory,
  reorderCatalogCategories as normalizeCategoryOrder,
} from '../../domain/catalogCategory'

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createGetCatalogCategories({ catalogRepository }) {
  return async function getCatalogCategories({ ramoId } = {}) {
    const categories = await catalogRepository.getCategories()
    if (!ramoId) return categories
    return categories.filter((category) => category.ramo === ramoId)
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createSaveCatalogCategory({ catalogRepository }) {
  return async function saveCatalogCategory({ category, editingId = null }) {
    const normalized = normalizeCatalogCategory(category)
    if (editingId != null) {
      await catalogRepository.updateCategory({ ...normalized, id: editingId })
      return editingId
    }

    const categories = await catalogRepository.getCategories()
    if (categories.some((item) => item.id === normalized.id)) {
      throw new Error('Ya existe una categoría con ese identificador.')
    }
    normalized.order = categories.filter((item) => item.ramo === category.ramo).length + 1
    return catalogRepository.addCategory(normalized)
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createDeleteCatalogCategory({ catalogRepository }) {
  return async function deleteCatalogCategory(id) {
    if (!id) throw new Error('ID de categoría inválido')

    const categories = await catalogRepository.getCategories()
    const category = categories.find((item) => item.id === id)
    if (category) {
      const products = await catalogRepository.getProducts()
      if (products.some((product) => product.ramo === category.ramo && product.group === id)) {
        throw new Error('No se puede eliminar una categoría que tiene productos asociados.')
      }
    }

    return catalogRepository.deleteCategory(id)
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createReorderCatalogCategories({ catalogRepository }) {
  return async function reorderCatalogCategories(categories) {
    return catalogRepository.reorderCategories(normalizeCategoryOrder(categories))
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createSeedCatalogCategories({ catalogRepository }) {
  return async function seedCatalogCategories(defaultCategories) {
    return catalogRepository.seedCategories(defaultCategories)
  }
}
