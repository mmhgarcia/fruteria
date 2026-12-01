import {
  createAdminSession as createSessionRecord,
  getActiveAdminSession,
  getAdminSessionRemainingTime,
  normalizePinBlockUntil,
  PIN_CONFIG,
} from '../../domain/security/adminSession'

export function createStartAdminSession({ adminSessionRepository, clock = () => new Date() }) {
  return function startAdminSession(hours = 8, minutes = 0) {
    const session = createSessionRecord({ hours, minutes, now: clock() })
    return adminSessionRepository.saveSession(session)
  }
}

export function createGetAdminSession({ adminSessionRepository, clock = () => new Date() }) {
  return function getAdminSession() {
    const session = adminSessionRepository.getSession()
    const activeSession = getActiveAdminSession(session, clock())
    if (session && !activeSession) adminSessionRepository.clearSession()
    return activeSession
  }
}

export function createEndAdminSession({ adminSessionRepository }) {
  return function endAdminSession() {
    return adminSessionRepository.clearSession()
  }
}

export function createGetPinBlockUntil({ adminSessionRepository, clock = () => new Date() }) {
  return function getPinBlockUntil() {
    const storedBlockUntil = adminSessionRepository.getPinBlockUntil()
    const blockUntil = normalizePinBlockUntil(storedBlockUntil, clock())
    if (storedBlockUntil && !blockUntil) adminSessionRepository.clearPinBlock()
    return blockUntil
  }
}

export function createBlockPinAttempts({ adminSessionRepository, clock = () => new Date() }) {
  return function blockPinAttempts() {
    const until = new Date(clock().getTime() + PIN_CONFIG.BLOQUEO_MINUTOS * 60 * 1000)
    adminSessionRepository.setPinBlockUntil(until.toISOString())
    return until
  }
}

export function createGetRemainingAdminSessionTime({ getAdminSession, clock = () => new Date() }) {
  return function getRemainingAdminSessionTime() {
    return getAdminSessionRemainingTime(getAdminSession(), clock())
  }
}

export { PIN_CONFIG }
