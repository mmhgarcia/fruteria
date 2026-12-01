import { normalizeCatalogRamo } from '../../domain/catalogRamo'

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createGetCatalogRamos({ catalogRepository }) {
  return async function getCatalogRamos() {
    return catalogRepository.getRamos()
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createSaveCatalogRamo({ catalogRepository }) {
  return async function saveCatalogRamo({ ramo, editingId = null }) {
    const normalized = normalizeCatalogRamo(ramo)

    if (editingId != null) {
      await catalogRepository.updateRamo({ ...normalized, id: editingId })
      return editingId
    }

    const ramos = await catalogRepository.getRamos()
    if (ramos.some((item) => item.id === normalized.id)) {
      throw new Error('Ya existe un ramo con ese identificador.')
    }
    await catalogRepository.addRamo(normalized)
    return normalized.id
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createSeedCatalogRamos({ catalogRepository }) {
  return async function seedCatalogRamos(defaultRamos) {
    if (!Array.isArray(defaultRamos)) throw new Error('Lista de ramos inválida')
    return catalogRepository.seedRamos(defaultRamos.map(normalizeCatalogRamo))
  }
}

/** @param {{ catalogRepository: import('../ports/catalogRepository').CatalogRepository }} dependencies */
export function createDeleteCatalogRamo({ catalogRepository }) {
  return async function deleteCatalogRamo(id) {
    if (!id) throw new Error('ID de ramo inválido')

    const [products, categories] = await Promise.all([
      catalogRepository.getProducts(),
      catalogRepository.getCategories(),
    ])
    if (
      products.some((product) => product.ramo === id) ||
      categories.some((category) => category.ramo === id)
    ) {
      throw new Error('No se puede eliminar un ramo con productos o categorías asociados.')
    }

    return catalogRepository.deleteRamo(id)
  }
}
