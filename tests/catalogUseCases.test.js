import { describe, expect, it, vi } from 'vitest'
import {
  createGetCatalogProducts,
  createSaveCatalogProduct,
  createDeleteCatalogProduct,
  createSeedCatalogProducts,
} from '../src/features/catalog/application/use-cases/catalogProducts'
import {
  createGetCatalogCategories,
  createSaveCatalogCategory,
  createDeleteCatalogCategory,
  createReorderCatalogCategories,
} from '../src/features/catalog/application/use-cases/catalogCategories'
import {
  createGetCatalogRamos,
  createSaveCatalogRamo,
  createDeleteCatalogRamo,
} from '../src/features/catalog/application/use-cases/catalogRamos'

describe('catalog use cases', () => {
  it('filters products by ramo and validates product data', async () => {
    const catalogRepository = {
      getProducts: vi.fn().mockResolvedValue([
        { id: 1, name: 'Manzana', ramo: 'fruteria', um: 'kg', price: 2 },
        { id: 2, name: 'Leche', ramo: 'charcuteria', um: 'unidad', price: 3 },
      ]),
      addProduct: vi.fn().mockResolvedValue(3),
    }

    const getProducts = createGetCatalogProducts({ catalogRepository })
    await expect(getProducts({ ramoId: 'fruteria' })).resolves.toEqual([
      { id: 1, name: 'Manzana', ramo: 'fruteria', um: 'kg', price: 2 },
    ])

    const saveProduct = createSaveCatalogProduct({ catalogRepository })
    await expect(saveProduct({
      product: { name: '  Queso  ', ramo: 'charcuteria', um: 'kg', price: '4.5', stockMin: '', puntoPedido: '' },
    })).resolves.toBe(3)
    expect(catalogRepository.addProduct).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Queso',
      price: 4.5,
      stockMin: null,
      puntoPedido: null,
    }))
  })

  it('updates, deletes and seeds catalog products', async () => {
    const catalogRepository = {
      updateProduct: vi.fn().mockResolvedValue(7),
      deleteProduct: vi.fn().mockResolvedValue(),
      seedProducts: vi.fn().mockResolvedValue([{ id: 1 }]),
    }

    const saveProduct = createSaveCatalogProduct({ catalogRepository })
    await expect(saveProduct({
      product: { name: 'Tomate', ramo: 'fruteria', um: 'kg', price: 2 },
      editingId: 7,
    })).resolves.toBe(7)

    await createDeleteCatalogProduct({ catalogRepository })(7)
    await createSeedCatalogProducts({ catalogRepository })([{ name: 'A' }])
    expect(catalogRepository.updateProduct).toHaveBeenCalled()
    expect(catalogRepository.deleteProduct).toHaveBeenCalledWith(7)
    expect(catalogRepository.seedProducts).toHaveBeenCalledWith([{ name: 'A' }])
  })

  it('manages categories, duplicate ids and reorder', async () => {
    const catalogRepository = {
      getCategories: vi.fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ id: 'bebidas', ramo: 'charcuteria' }]),
      addCategory: vi.fn().mockResolvedValue('bebidas'),
      updateCategory: vi.fn().mockResolvedValue('bebidas'),
      deleteCategory: vi.fn().mockResolvedValue(),
      reorderCategories: vi.fn().mockImplementation(async (categories) => categories),
    }

    const getCategories = createGetCatalogCategories({ catalogRepository })
    await expect(getCategories({ ramoId: 'fruteria' })).resolves.toEqual([])

    const saveCategory = createSaveCatalogCategory({ catalogRepository })
    await expect(saveCategory({
      category: { id: ' Bebidas ', name: ' Bebidas ', ramo: 'charcuteria', order: 0 },
    })).resolves.toBe('bebidas')

    await expect(saveCategory({
      category: { id: 'bebidas', name: 'Bebidas', ramo: 'charcuteria', order: 0 },
    })).rejects.toThrow(/Ya existe/)

    const reorder = createReorderCatalogCategories({ catalogRepository })
    await expect(reorder([
      { id: 'a', ramo: 'fruteria' },
      { id: 'b', ramo: 'fruteria' },
    ])).resolves.toEqual([
      { id: 'a', ramo: 'fruteria', order: 1 },
      { id: 'b', ramo: 'fruteria', order: 2 },
    ])
  })

  it('manages ramos and normalizes identifiers', async () => {
    const catalogRepository = {
      getRamos: vi.fn().mockResolvedValue([]),
      addRamo: vi.fn().mockResolvedValue('carniceria'),
      updateRamo: vi.fn().mockResolvedValue('carniceria'),
      deleteRamo: vi.fn().mockResolvedValue(),
    }

    const saveRamo = createSaveCatalogRamo({ catalogRepository })
    await expect(saveRamo({
      ramo: { id: ' Carnicería Especial ', name: ' Carnicería Especial ', activo: true },
    })).resolves.toBe('carniceria-especial')
    expect(catalogRepository.addRamo).toHaveBeenCalledWith(expect.objectContaining({
      id: 'carniceria-especial',
    }))

    await createDeleteCatalogRamo({ catalogRepository })('carniceria')
    expect(catalogRepository.deleteRamo).toHaveBeenCalledWith('carniceria')
  })
})
