/**
 * @typedef {object} SalesRepository
 * @property {(command: {
 *   sale: object,
 *   items: Array<{ id: number, name?: string, qty: number }>
 * }) => Promise<{
 *   saleId: number,
 *   descontados: Array,
 *   faltantes: Array,
 *   alertas: Array
 * }>} confirmSale
 * @property {(start: Date, end: Date) => Promise<object[]>} getByDateRange
 */

export {}
