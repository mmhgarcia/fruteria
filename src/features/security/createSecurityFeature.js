import { createLocalStorageAdminSessionRepository } from './adapters/storage/localStorage/adminSessionRepository'
import { createWebCryptoPinHasher } from './adapters/security/webCryptoPinHasher'
import {
  createBlockPinAttempts,
  createEndAdminSession,
  createGetAdminSession,
  createGetPinBlockUntil,
  createGetRemainingAdminSessionTime,
  createStartAdminSession,
} from './application/use-cases/manageAdminSession'
import { createHashAdminPin, createVerifyAdminPin } from './application/use-cases/verifyAdminPin'
import { createRecordFailedPinAttempts } from './application/use-cases/recordFailedPinAttempts'

export function createSecurityFeature({
  adminSessionRepository = createLocalStorageAdminSessionRepository(),
  pinHasher = createWebCryptoPinHasher(),
  securityAuditPort,
}) {
  if (typeof securityAuditPort?.recordFailedPinAttempts !== 'function') {
    throw new Error('Security requiere un puerto de auditoría para intentos fallidos de PIN')
  }

  const getAdminSession = createGetAdminSession({ adminSessionRepository })

  return Object.freeze({
    startAdminSession: createStartAdminSession({ adminSessionRepository }),
    getAdminSession,
    isAdminSessionActive: () => getAdminSession() !== null,
    endAdminSession: createEndAdminSession({ adminSessionRepository }),
    getPinBlockUntil: createGetPinBlockUntil({ adminSessionRepository }),
    blockPinAttempts: createBlockPinAttempts({ adminSessionRepository }),
    getRemainingAdminSessionTime: createGetRemainingAdminSessionTime({ getAdminSession }),
    hashAdminPin: createHashAdminPin({ pinHasher }),
    verifyAdminPin: createVerifyAdminPin({ pinHasher }),
    recordFailedPinAttempts: createRecordFailedPinAttempts({ securityAuditPort }),
  })
}
