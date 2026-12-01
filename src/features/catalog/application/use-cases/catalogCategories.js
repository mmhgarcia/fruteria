export function createGetCatalogCategories({ catalogRepository }) {
  return async function getCatalogCategories({ ramoId } = {}) {
    const categories = await catalogRepository.getCategories()
    if (!ramoId) return categories
    return categories.filter((category) => category.ramo === ramoId)
  }
}

export function createSaveCatalogCategory({ catalogRepository }) {
  return async function saveCatalogCategory({ category, editingId = null }) {
    if (!category?.name?.trim()) throw new Error('El nombre de la categoría es obligatorio')
    if (!category.ramo) throw new Error('Ramo de categoría inválido')

    const id = String(category.id || '')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, '-')
    if (!id) throw new Error('El identificador es obligatorio')

    const normalized = { ...category, id, name: category.name.trim(), order: Number(category.order) || 0 }
    if (editingId != null) {
      await catalogRepository.updateCategory({ ...normalized, id: editingId })
      return editingId
    }

    const categories = await catalogRepository.getCategories()
    if (categories.some((item) => item.id === id)) {
      throw new Error('Ya existe una categoría con ese identificador.')
    }
    normalized.order = categories.filter((item) => item.ramo === category.ramo).length + 1
    return catalogRepository.addCategory(normalized)
  }
}

export function createDeleteCatalogCategory({ catalogRepository }) {
  return async function deleteCatalogCategory(id) {
    if (!id) throw new Error('ID de categoría inválido')
    return catalogRepository.deleteCategory(id)
  }
}

export function createReorderCatalogCategories({ catalogRepository }) {
  return async function reorderCatalogCategories(categories) {
    if (!Array.isArray(categories)) throw new Error('Lista de categorías inválida')
    const reordered = categories.map((category, index) => ({ ...category, order: index + 1 }))
    return catalogRepository.reorderCategories(reordered)
  }
}

export function createSeedCatalogCategories({ catalogRepository }) {
  return async function seedCatalogCategories(defaultCategories) {
    return catalogRepository.seedCategories(defaultCategories)
  }
}
