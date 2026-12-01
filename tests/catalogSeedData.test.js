import { describe, expect, it } from 'vitest'
import { defaultProducts as catalogProducts } from '../src/features/catalog/data/defaultProducts'
import {
  CATALOGO_RAMOS as catalogRamos,
  getRamoPorId as getCatalogRamoPorId,
} from '../src/features/catalog/data/catalogRamos'

describe('catalog seed data compatibility', () => {
  it('exposes catalog-owned seed data', () => {
    expect(catalogProducts.length).toBeGreaterThan(0)
    expect(catalogRamos.length).toBeGreaterThan(0)
    expect(getCatalogRamoPorId('fruteria')).toBe(catalogRamos[0])
  })
})
