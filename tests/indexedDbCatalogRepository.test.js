import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import 'fake-indexeddb/auto'
import { createIndexedDbCatalogRepository } from '../src/features/catalog/adapters/persistence/indexeddb/indexedDbCatalogRepository'

const DB_NAME = 'fruteria-db'

function deleteDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

beforeEach(deleteDatabase)
afterEach(deleteDatabase)

describe('IndexedDB catalog repository', () => {
  it('seeds default ramos idempotently without overwriting existing ramos', async () => {
    const repository = createIndexedDbCatalogRepository()
    await repository.addRamo({ id: 'personalizado', name: 'Mi ramo', activo: false })

    const defaults = [
      {
        id: 'fruteria',
        name: 'Frutería',
        icon: '🍎',
        activo: true,
        products: [{ name: 'No se persiste en la store ramos' }],
        categories: [{ name: 'Tampoco se persiste aquí' }],
      },
      { id: 'personalizado', name: 'Nombre semilla', activo: true },
    ]

    await repository.seedRamos(defaults)
    const ramos = await repository.seedRamos(defaults)

    expect(ramos).toHaveLength(2)
    expect(ramos).toContainEqual({
      id: 'personalizado',
      name: 'Mi ramo',
      activo: false,
    })
    expect(ramos).toContainEqual({
      id: 'fruteria',
      name: 'Frutería',
      icon: '🍎',
      activo: true,
    })
  })
})
