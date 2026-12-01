/**
 * @typedef {object} ExchangeRateRepository
 * @property {() => Promise<object[]>} getAll
 * @property {(rate: { fecha_tasa: string, tasa: number }) => Promise<number>} add
 * @property {(id: number, rate: { fecha_tasa: string, tasa: number }) => Promise<number>} update
 * @property {(id: number) => Promise<void>} delete
 */

export {}
