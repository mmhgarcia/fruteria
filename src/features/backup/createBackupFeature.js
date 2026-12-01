import { createBackupLocalStorageRepository } from './adapters/storage/localStorage/backupLocalStorageRepository'
import { createBrowserBackupFileGateway } from './adapters/browser/backupFileGateway'
import { createBackupService } from './application/use-cases/backupService'

export function createBackupFeature({
  backupRepository,
  localStorageRepository = createBackupLocalStorageRepository(),
  securityPort,
  auditPort,
  fileGateway = createBrowserBackupFileGateway(),
  clock,
}) {
  return createBackupService({
    backupRepository,
    localStorageRepository,
    securityPort,
    auditPort,
    fileGateway,
    clock,
  })
}
