import { normalizeCatalogIdentifier } from './catalogIdentifier'

export function normalizeCatalogCategory(category) {
  if (typeof category?.name !== 'string' || !category.name.trim()) {
    throw new Error('El nombre de la categoría es obligatorio')
  }
  if (!category.ramo) throw new Error('Ramo de categoría inválido')

  const id = normalizeCatalogIdentifier(category.id)
  if (!id) throw new Error('El identificador es obligatorio')

  return {
    ...category,
    id,
    name: category.name.trim(),
    order: Number(category.order) || 0,
  }
}

export function reorderCatalogCategories(categories) {
  if (!Array.isArray(categories)) throw new Error('Lista de categorías inválida')
  return categories.map((category, index) => ({ ...category, order: index + 1 }))
}
