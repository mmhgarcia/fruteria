import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import 'fake-indexeddb/auto'
import { confirmSale } from '../src/app/compositionRoot'
import { openDB } from '../src/utils/db'

function completeTransaction(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

function readAll(db, storeName) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

describe('confirmSale integration', () => {
  let db

  beforeEach(async () => {
    db = await openDB()
    const clearTx = db.transaction(['products', 'sales', 'stock_movements'], 'readwrite')
    clearTx.objectStore('products').clear()
    clearTx.objectStore('sales').clear()
    clearTx.objectStore('stock_movements').clear()
    await completeTransaction(clearTx)

    const seedTx = db.transaction('products', 'readwrite')
    seedTx.objectStore('products').put({
      id: 1,
      name: 'Manzana',
      stock: 5,
      stockMin: 1,
      puntoPedido: 2,
    })
    await completeTransaction(seedTx)
  })

  afterEach(() => {
    db?.close()
  })

  it('persists sale, stock deduction and movement through the application composition', async () => {
    const result = await confirmSale({
      cart: [{
        id: 1,
        name: 'Manzana',
        icon: '🍎',
        um: 'kg',
        price: 2,
        qty: 2,
        totalUSD: 4,
      }],
      tasa: 36.5,
      paymentData: {
        efectivoBS: 146,
        totalPagado: 146,
        vuelto: 0,
      },
    })

    const [sale] = await readAll(db, 'sales')
    const [product] = await readAll(db, 'products')
    const [movement] = await readAll(db, 'stock_movements')

    expect(result.sale.id).toBe(sale.id)
    expect(sale).toMatchObject({
      totalUSD: 4,
      totalBS: 146,
      efectivoBS: 146,
      items: [{ id: 1, name: 'Manzana', qty: 2, totalUSD: 4 }],
    })
    expect(product.stock).toBe(3)
    expect(movement).toMatchObject({
      productId: 1,
      tipo: 'venta',
      cantidad: 2,
      stockAnterior: 5,
      stockNuevo: 3,
      ref: { saleId: sale.id },
    })
  })
})
