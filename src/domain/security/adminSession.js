export const PIN_CONFIG = Object.freeze({
  MAX_INTENTOS: 3,
  BLOQUEO_MINUTOS: 5,
})

export function normalizeAdminSessionDuration(hours = 8, minutes = 0) {
  const normalizedHours = Number(hours)
  const normalizedMinutes = Number(minutes)
  const durationMinutes = (normalizedHours * 60) + normalizedMinutes

  if (
    !Number.isInteger(normalizedHours)
    || !Number.isInteger(normalizedMinutes)
    || normalizedHours < 0
    || normalizedHours > 24
    || normalizedMinutes < 0
    || normalizedMinutes > 59
  ) {
    throw new Error('Las horas deben estar entre 0 y 24, y los minutos entre 0 y 59')
  }
  if (durationMinutes < 1) {
    throw new Error('La duración de la sesión debe ser de al menos un minuto')
  }

  return { hours: normalizedHours, minutes: normalizedMinutes }
}

export function createAdminSession({ hours = 8, minutes = 0, now = new Date() }) {
  const duration = normalizeAdminSessionDuration(hours, minutes)
  const durationMinutes = (duration.hours * 60) + duration.minutes
  const nowDate = now instanceof Date ? now : new Date(now)
  if (!Number.isFinite(nowDate.getTime())) {
    throw new Error('La fecha de inicio de sesión no es válida')
  }

  return {
    autorizado: true,
    expiresAt: new Date(nowDate.getTime() + durationMinutes * 60 * 1000).toISOString(),
  }
}

export function getActiveAdminSession(session, now = new Date()) {
  if (!session || session.autorizado !== true) return null
  const expiresAt = new Date(session.expiresAt)
  const nowDate = now instanceof Date ? now : new Date(now)
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= nowDate) return null
  return session
}

export function getAdminSessionRemainingTime(session, now = new Date()) {
  const activeSession = getActiveAdminSession(session, now)
  if (!activeSession) return null
  const milliseconds = new Date(activeSession.expiresAt) - new Date(now)
  return {
    horas: Math.floor(milliseconds / (60 * 60 * 1000)),
    minutos: Math.floor((milliseconds % (60 * 60 * 1000)) / (60 * 1000)),
  }
}

export function normalizePinBlockUntil(value, now = new Date()) {
  if (!value) return null
  const until = new Date(value)
  const nowDate = now instanceof Date ? now : new Date(now)
  return Number.isFinite(until.getTime()) && until > nowDate ? until : null
}
