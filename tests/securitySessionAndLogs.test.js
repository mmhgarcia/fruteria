import { describe, expect, it, vi } from 'vitest'
import {
  getActiveAdminSession,
  getAdminSessionRemainingTime,
  createAdminSession,
  normalizePinBlockUntil,
  normalizeAdminSessionDuration,
} from '../src/features/security/domain/adminSession'
import {
  countUnreadAlerts,
  createSystemLog,
  filterSystemLogs,
  sanitizeSystemLogEntry,
  SYSTEM_LOG_TYPES,
} from '../src/features/logs/domain/systemLog'
import {
  createEndAdminSession,
  createGetAdminSession,
  createStartAdminSession,
} from '../src/features/security/application/use-cases/manageAdminSession'
import { createVerifyAdminPin } from '../src/features/security/application/use-cases/verifyAdminPin'
import {
  createAddSystemLog,
  createGetUnreadAlertCount,
} from '../src/features/logs/application/use-cases/manageSystemLogs'
import { createLogsFeature } from '../src/features/logs'
import { createSecurityFeature } from '../src/features/security'

describe('admin session and security domain', () => {
  const now = new Date('2026-12-01T12:00:00.000Z')

  it('creates valid sessions and rejects durations below one minute', () => {
    const session = createAdminSession({ hours: 0, minutes: 1, now })
    expect(session.expiresAt).toBe('2026-12-01T12:01:00.000Z')
    expect(getActiveAdminSession(session, now)).toEqual(session)
    expect(getActiveAdminSession(session, new Date(session.expiresAt))).toBeNull()
    expect(getAdminSessionRemainingTime(session, now)).toEqual({ horas: 0, minutos: 1 })
    expect(() => createAdminSession({ hours: 0, minutes: 0, now })).toThrow(/al menos un minuto/)
    expect(() => normalizeAdminSessionDuration(25, 0)).toThrow(/horas/)
  })

  it('persists and expires administrative sessions through the session port', () => {
    const adminSessionRepository = {
      saveSession: vi.fn((session) => session),
      getSession: vi.fn().mockReturnValue({
        autorizado: true,
        expiresAt: '2026-12-01T11:59:00.000Z',
      }),
      clearSession: vi.fn(),
    }
    const clock = () => now
    const startSession = createStartAdminSession({ adminSessionRepository, clock })
    const getSession = createGetAdminSession({ adminSessionRepository, clock })
    const endSession = createEndAdminSession({ adminSessionRepository })

    expect(startSession(1, 0).expiresAt).toBe('2026-12-01T13:00:00.000Z')
    expect(getSession()).toBeNull()
    expect(adminSessionRepository.clearSession).toHaveBeenCalledOnce()
    endSession()
    expect(adminSessionRepository.clearSession).toHaveBeenCalledTimes(2)
    expect(normalizePinBlockUntil('2026-12-01T12:05:00.000Z', now)).toEqual(
      new Date('2026-12-01T12:05:00.000Z'),
    )
  })

  it('records failed PIN attempts through the injected audit port', async () => {
    const securityAuditPort = { recordFailedPinAttempts: vi.fn().mockResolvedValue(1) }
    const feature = createSecurityFeature({
      adminSessionRepository: {},
      pinHasher: { hash: vi.fn() },
      securityAuditPort,
    })

    await expect(feature.recordFailedPinAttempts({
      failedAttempts: 3,
      mode: 'config',
      userAgent: 'test-agent',
    })).resolves.toBe(1)
    expect(securityAuditPort.recordFailedPinAttempts).toHaveBeenCalledWith({
      failedAttempts: 3,
      mode: 'config',
      userAgent: 'test-agent',
      timestamp: expect.any(String),
    })
    expect(() => feature.recordFailedPinAttempts({
      failedAttempts: 2,
      mode: 'config',
      userAgent: 'test-agent',
    })).toThrow(/límite/)
    expect(() => createSecurityFeature({
      adminSessionRepository: {},
      pinHasher: { hash: vi.fn() },
    })).toThrow(/puerto de auditoría/)
  })
})

describe('PIN verification and system logs', () => {
  it('upgrades valid legacy PINs and never accepts a wrong PIN', async () => {
    const pinHasher = { hash: vi.fn().mockResolvedValue('a'.repeat(64)) }
    const verifyPin = createVerifyAdminPin({ pinHasher })

    await expect(verifyPin('1234', '1234')).resolves.toEqual({
      valid: true,
      upgradedPin: 'a'.repeat(64),
    })
    await expect(verifyPin('1234', '9999')).resolves.toEqual({
      valid: false,
      upgradedPin: null,
    })
    await expect(verifyPin('a'.repeat(64), '1234')).resolves.toEqual({
      valid: true,
      upgradedPin: null,
    })
  })

  it('validates, filters and counts unread alert logs', async () => {
    const logs = [
      { type: SYSTEM_LOG_TYPES.ALERT, timestamp: '2026-12-01T12:02:00.000Z' },
      { type: SYSTEM_LOG_TYPES.INFO, timestamp: '2026-12-01T12:03:00.000Z' },
      { type: SYSTEM_LOG_TYPES.ALERT, timestamp: '2026-12-01T11:59:00.000Z' },
    ]
    const systemLogRepository = {
      add: vi.fn().mockResolvedValue(1),
      getAll: vi.fn().mockResolvedValue(logs),
    }
    const alertReadAtRepository = { get: vi.fn().mockReturnValue('2026-12-01T12:00:00.000Z') }
    const addLog = createAddSystemLog({
      systemLogRepository,
      clock: () => new Date('2026-12-01T12:04:00.000Z'),
    })
    await addLog(SYSTEM_LOG_TYPES.WARNING, 'Prueba')
    expect(systemLogRepository.add).toHaveBeenCalledWith(expect.objectContaining({
      type: SYSTEM_LOG_TYPES.WARNING,
      timestamp: '2026-12-01T12:04:00.000Z',
    }))
    expect(() => createSystemLog({ type: 'UNKNOWN', message: 'Prueba' })).toThrow(/Tipo de log/)
    expect(createSystemLog({
      type: SYSTEM_LOG_TYPES.ALERT,
      message: 'Intento fallido',
      details: { pinIngresado: '1234', failedAttempts: 1 },
    }).details).toEqual({ failedAttempts: 1 })
    expect(filterSystemLogs(logs, {
      type: SYSTEM_LOG_TYPES.ALERT,
      limit: 1,
    })).toHaveLength(1)
    await expect(createGetUnreadAlertCount({
      systemLogRepository,
      alertReadAtRepository,
    })()).resolves.toBe(1)
    expect(countUnreadAlerts(logs, 'invalid')).toBe(2)
  })

  it('strips legacy attempted PIN details before display and backup', () => {
    expect(sanitizeSystemLogEntry({
      id: 8,
      details: { pinIngresado: '1234', failedAttempts: 3 },
    })).toEqual({
      entry: { id: 8, details: { failedAttempts: 3 } },
      changed: true,
    })
  })

  it('assembles log use cases from injected persistence ports', async () => {
    const systemLogRepository = {
      add: vi.fn().mockResolvedValue(1),
      getAll: vi.fn().mockResolvedValue([
        { type: SYSTEM_LOG_TYPES.ALERT, timestamp: '2026-12-01T12:02:00.000Z' },
      ]),
      clear: vi.fn().mockResolvedValue(undefined),
    }
    const alertReadAtRepository = {
      get: vi.fn().mockReturnValue('2026-12-01T12:00:00.000Z'),
      set: vi.fn((timestamp) => timestamp),
    }
    const feature = createLogsFeature({ systemLogRepository, alertReadAtRepository })

    expect(feature.getAlertReadAt()).toBe('2026-12-01T12:00:00.000Z')
    await expect(feature.getUnreadAlertCount()).resolves.toBe(1)
    await expect(feature.addSystemLog(SYSTEM_LOG_TYPES.INFO, 'Aplicación iniciada')).resolves.toBe(1)
  })
})
