import {
  blockPinAttempts,
  endAdminSession,
  getAdminSession,
  getPinBlockUntil,
  getRemainingAdminSessionTime,
  isAdminSessionActive,
  PIN_CONFIG,
  startAdminSession,
} from '../app/compositionRoot'

export const crearSesion = (horas = 8, minutos = 0) => startAdminSession(horas, minutos)
export const getSesion = getAdminSession
export const estaDesbloqueado = isAdminSessionActive
export const bloquearSesion = endAdminSession
export const tiempoRestanteSesion = getRemainingAdminSessionTime
export const getBloqueoFuerzaBruta = getPinBlockUntil
export const bloquearFuerzaBruta = blockPinAttempts
export { PIN_CONFIG }
