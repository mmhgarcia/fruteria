export function createGetCatalogRamos({ catalogRepository }) {
  return async function getCatalogRamos() {
    return catalogRepository.getRamos()
  }
}

export function createSaveCatalogRamo({ catalogRepository }) {
  return async function saveCatalogRamo({ ramo, editingId = null }) {
    if (!ramo?.name?.trim()) throw new Error('El nombre del ramo es obligatorio')

    const id = String(ramo.id || '')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, '-')
    if (!id) throw new Error('El identificador es obligatorio')

    const normalized = {
      ...ramo,
      id,
      name: ramo.name.trim(),
      activo: ramo.activo !== false,
    }

    if (editingId != null) {
      await catalogRepository.updateRamo({ ...normalized, id: editingId })
      return editingId
    }

    const ramos = await catalogRepository.getRamos()
    if (ramos.some((item) => item.id === id)) {
      throw new Error('Ya existe un ramo con ese identificador.')
    }
    await catalogRepository.addRamo(normalized)
    return normalized.id
  }
}

export function createDeleteCatalogRamo({ catalogRepository }) {
  return async function deleteCatalogRamo(id) {
    if (!id) throw new Error('ID de ramo inválido')
    return catalogRepository.deleteRamo(id)
  }
}
