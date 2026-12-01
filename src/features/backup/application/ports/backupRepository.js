/**
 * @typedef {object} BackupRepository
 * @property {() => Promise<object>} readBusinessData
 * @property {(storeName: string) => Promise<object[]>} readStoreAll
 * @property {(data: object) => Promise<void>} replaceBusinessData
 * @property {(record: object) => Promise<void>} addRecord
 * @property {() => Promise<object[]>} getRecords
 * @property {(id: string) => Promise<void>} deleteRecord
 */

export {}
