import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import 'fake-indexeddb/auto'
import {
  reportsUseCases,
} from '../src/app/compositionRoot'
import { openDB } from '../src/shared/infrastructure/indexeddb/database'

const { getDailyTicketsReport, getSalesSummaryReport } = reportsUseCases

function completeTransaction(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

describe('sales reports integration', () => {
  let db

  beforeEach(async () => {
    db = await openDB()
    const tx = db.transaction('sales', 'readwrite')
    const store = tx.objectStore('sales')
    store.clear()
    store.add({ date: '2026-12-01T00:00:00.000Z', totalUSD: 3, totalBS: 109.5, items: [] })
    store.add({ date: '2026-12-01T23:59:59.999Z', totalUSD: 5, totalBS: 182.5, items: [] })
    store.add({ date: '2026-12-02T00:00:00.000Z', totalUSD: 100, totalBS: 3650, items: [] })
    await completeTransaction(tx)
  })

  afterEach(() => {
    db?.close()
  })

  it('queries the inclusive interval from IndexedDB through the report use case', async () => {
    const start = new Date('2026-12-01T00:00:00.000Z')
    const end = new Date('2026-12-01T23:59:59.999Z')

    await expect(getSalesSummaryReport({ start, end })).resolves.toMatchObject({
      totalVentas: 2,
      totalUSD: 8,
      totalBS: 292,
    })

    await expect(getDailyTicketsReport({ start, end })).resolves.toMatchObject({
      totalUSD: 8,
      totalBS: 292,
      sales: expect.arrayContaining([
        expect.objectContaining({ totalUSD: 3 }),
        expect.objectContaining({ totalUSD: 5 }),
      ]),
    })
  })
})
