import { normalizeCatalogIdentifier } from './catalogIdentifier'

export function normalizeCatalogRamo(ramo) {
  if (typeof ramo?.name !== 'string' || !ramo.name.trim()) {
    throw new Error('El nombre del ramo es obligatorio')
  }

  const id = normalizeCatalogIdentifier(ramo.id)
  if (!id) throw new Error('El identificador es obligatorio')

  return {
    ...ramo,
    id,
    name: ramo.name.trim(),
    activo: ramo.activo !== false,
  }
}
