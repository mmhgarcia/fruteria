import { PIN_CONFIG } from '../../domain/adminSession'

export function createRecordFailedPinAttempts({ securityAuditPort, clock = () => new Date() }) {
  return function recordFailedPinAttempts({ failedAttempts, mode, userAgent }) {
    if (!Number.isInteger(failedAttempts) || failedAttempts < PIN_CONFIG.MAX_INTENTOS) {
      throw new Error('La auditoría requiere alcanzar el límite de intentos fallidos')
    }

    return securityAuditPort.recordFailedPinAttempts({
      failedAttempts,
      mode,
      userAgent,
      timestamp: clock().toISOString(),
    })
  }
}
