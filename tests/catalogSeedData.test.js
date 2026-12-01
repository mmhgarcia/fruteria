import { describe, expect, it } from 'vitest'
import { defaultProducts as catalogProducts } from '../src/features/catalog/data/defaultProducts'
import {
  CATALOGO_RAMOS as catalogRamos,
  getRamoPorId as getCatalogRamoPorId,
} from '../src/features/catalog/data/catalogRamos'
import { defaultProducts as legacyProducts } from '../src/data/products'
import {
  CATALOGO_RAMOS as legacyRamos,
  getRamoPorId as legacyGetRamoPorId,
} from '../src/data/ramos'

describe('catalog seed data compatibility', () => {
  it('keeps legacy data imports as aliases to the catalog-owned sources', () => {
    expect(legacyProducts).toBe(catalogProducts)
    expect(legacyRamos).toBe(catalogRamos)
    expect(legacyGetRamoPorId).toBe(getCatalogRamoPorId)
  })
})
