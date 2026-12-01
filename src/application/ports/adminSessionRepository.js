/**
 * @typedef {object} AdminSessionRepository
 * @property {() => object|null} getSession
 * @property {(session: object) => object} saveSession
 * @property {() => void} clearSession
 * @property {() => string|null} getPinBlockUntil
 * @property {(timestamp: string) => string} setPinBlockUntil
 * @property {() => void} clearPinBlock
 */

export {}
