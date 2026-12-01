import { openDB } from '../../../../../shared/infrastructure/indexeddb/database'

export function createIndexedDbSalesReportsRepository() {
  return {
    async getByDateRange(start, end) {
      if (!(start instanceof Date) || !Number.isFinite(start.getTime())) {
        throw new Error('Fecha inicial inválida')
      }
      if (!(end instanceof Date) || !Number.isFinite(end.getTime())) {
        throw new Error('Fecha final inválida')
      }
      if (start > end) throw new Error('La fecha inicial debe ser anterior a la fecha final')

      const db = await openDB()
      return new Promise((resolve, reject) => {
        const tx = db.transaction('sales', 'readonly')
        const request = tx.objectStore('sales').openCursor()
        const sales = []

        request.onsuccess = (event) => {
          const cursor = event.target.result
          if (!cursor) return

          const saleDate = new Date(cursor.value.date)
          if (saleDate >= start && saleDate <= end) sales.push(cursor.value)
          cursor.continue()
        }
        request.onerror = () => reject(request.error)
        tx.oncomplete = () => resolve(sales)
        tx.onabort = () => reject(tx.error)
        tx.onerror = () => reject(tx.error)
      })
    },
  }
}
