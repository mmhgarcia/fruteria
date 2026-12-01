import { BUSINESS_STORES, PERSISTENT_LOCAL_STORAGE_KEYS } from '../../domain/backupSchema'
import {
  buildEnvelope,
  validateBackup as validateEnvelope,
  validateBackupSources,
} from '../../domain/envelope'

export const SCOPE_COMPLETO = 'completo'
export const SCOPE_SOLO_DATOS = 'solo_datos'
export const MODE_MANUAL = 'manual'
export const MODE_AUTOMATICO = 'automatico'
export const AUTO_BACKUP_RETENTION = 4

const DEFAULT_PIN = '000000'
const SMALL_PAYLOAD_LIMIT = 5 * 1024 * 1024

function pad(value, length = 2) {
  return String(value).padStart(length, '0')
}

function parseJSONOrRaw(raw) {
  if (raw === null || raw === undefined) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

function serializeLocalValue(value) {
  return typeof value === 'string' ? value : JSON.stringify(value)
}

function buildStoreImpact(store, current, incoming) {
  const currentIds = new Set(current.map((record) => record.id))
  const incomingIds = new Set(incoming.map((record) => record.id))
  return {
    store,
    currentCount: current.length,
    incomingCount: incoming.length,
    added: incoming.filter((record) => !currentIds.has(record.id)).length,
    updated: incoming.filter((record) => currentIds.has(record.id)).length,
    removed: current.filter((record) => !incomingIds.has(record.id)).length,
  }
}

function buildLocalStorageImpact(local) {
  const keys = Object.keys(local || {})
  return {
    keys,
    count: keys.length,
    note: keys.length
      ? 'Se reemplazará la configuración local del dispositivo'
      : 'No se tocará la configuración local del dispositivo',
  }
}

function validateDependencies({ backupRepository, localStorageRepository, securityPort, auditPort, fileGateway }) {
  const dependencies = [
    [backupRepository, ['readBusinessData', 'readStoreAll', 'replaceBusinessData', 'addRecord', 'getRecords', 'deleteRecord'], 'backupRepository'],
    [localStorageRepository, ['readPersistent', 'restore', 'getItem', 'setItem'], 'localStorageRepository'],
    [securityPort, ['hashAdminPin'], 'securityPort'],
    [auditPort, ['addLog'], 'auditPort'],
    [fileGateway, ['download', 'buildFile', 'share'], 'fileGateway'],
  ]

  for (const [dependency, methods, name] of dependencies) {
    if (!dependency || methods.some((method) => typeof dependency[method] !== 'function')) {
      throw new Error(`Backup requiere una implementación válida de ${name}`)
    }
  }
}

export function createBackupService({
  backupRepository,
  localStorageRepository,
  securityPort,
  auditPort,
  fileGateway,
  clock = () => new Date(),
}) {
  validateDependencies({
    backupRepository,
    localStorageRepository,
    securityPort,
    auditPort,
    fileGateway,
  })

  function buildBackupId(date = clock()) {
    const year = date.getFullYear()
    const month = pad(date.getMonth() + 1)
    const day = pad(date.getDate())
    const hour = pad(date.getHours())
    const minute = pad(date.getMinutes())
    const second = pad(date.getSeconds())
    return `bk_${year}${month}${day}_${hour}${minute}${second}`
  }

  function buildBackupFilename({
    scope = SCOPE_COMPLETO,
    mode = MODE_MANUAL,
    date = clock(),
  } = {}) {
    const fecha = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    const hora = `${pad(date.getHours())}${pad(date.getMinutes())}`
    return `fruteria-pos_${fecha}_${hora}_${scope}_${mode}.json`
  }

  function buildStoreCounts(data) {
    const counts = {}
    for (const store of BUSINESS_STORES) {
      counts[store] = (data.indexedDB?.[store] || []).length
    }
    return counts
  }

  async function createBackup({
    scope = SCOPE_COMPLETO,
    mode = MODE_MANUAL,
    date = clock(),
  } = {}) {
    const indexedDB = await backupRepository.readBusinessData()
    const localStorage = scope === SCOPE_COMPLETO
      ? localStorageRepository.readPersistent(PERSISTENT_LOCAL_STORAGE_KEYS)
      : {}
    const data = { indexedDB, localStorage }

    const createdAt = date.toISOString()
    const backup = await buildEnvelope(data, { createdAt })
    const filename = buildBackupFilename({ scope, mode, date })
    const sizeBytes = new Blob([JSON.stringify(data)]).size
    const storeCounts = buildStoreCounts(data)
    const record = {
      id: buildBackupId(date),
      createdAt,
      filename,
      scope,
      sizeBytes,
      storeCounts,
      storage: 'local',
      mode,
    }

    return { backup, data, filename, createdAt, sizeBytes, storeCounts, record }
  }

  async function validateBackup(file) {
    let backup
    try {
      if (typeof file === 'string') {
        backup = JSON.parse(file)
      } else if (file && typeof file.text === 'function') {
        backup = JSON.parse(await file.text())
      } else if (file && typeof file === 'object') {
        backup = file
      } else {
        return { valid: false, errors: ['No se pudo leer el respaldo'], backup: null }
      }
    } catch {
      return { valid: false, errors: ['El archivo no es un JSON válido'], backup: null }
    }

    const envelopeResult = await validateEnvelope(backup)
    if (!envelopeResult.valid) {
      return { valid: false, errors: envelopeResult.errors, backup }
    }

    const sourcesResult = validateBackupSources(envelopeResult.data)
    if (!sourcesResult.valid) {
      return { valid: false, errors: sourcesResult.errors, backup }
    }

    return { valid: true, errors: [], backup }
  }

  async function previewBackup(file) {
    const { valid, errors, backup } = await validateBackup(file)
    if (!valid) return { valid: false, errors }

    const data = backup.data
    const impacts = []
    for (const store of BUSINESS_STORES) {
      const incoming = data.indexedDB?.[store] || []
      const current = await backupRepository.readStoreAll(store)
      impacts.push(buildStoreImpact(store, current, incoming))
    }

    const localStorage = buildLocalStorageImpact(data.localStorage)
    const summary = {
      mode: 'replace',
      storeCounts: buildStoreCounts(data),
      localStorageKeys: Object.keys(data.localStorage || {}),
    }

    return { valid: true, impacts, localStorage, summary }
  }

  async function restoreLocalStorage(local) {
    localStorageRepository.restore(local)

    const settingsRaw = localStorageRepository.getItem('fruteria-settings')
    if (!settingsRaw) return

    let settings
    try {
      settings = JSON.parse(settingsRaw)
    } catch (error) {
      throw new Error(`No se pudo leer la configuración restaurada: ${error.message}`)
    }
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      throw new Error('La configuración restaurada no tiene un formato válido')
    }

    settings.pin = await securityPort.hashAdminPin(DEFAULT_PIN)
    localStorageRepository.setItem('fruteria-settings', JSON.stringify(settings))
  }

  async function recordAudit(type, message, details) {
    try {
      await auditPort.addLog(type, message, details)
    } catch (error) {
      console.error(`No se pudo registrar la auditoría de backup (${message}):`, error)
    }
  }

  async function applyData(data, { fromRecordId = null } = {}) {
    const beforeRestore = await createBackup({
      scope: SCOPE_COMPLETO,
      mode: MODE_AUTOMATICO,
    })
    const beforeRestoreRecord = { ...beforeRestore.record }
    if (beforeRestore.sizeBytes <= SMALL_PAYLOAD_LIMIT) {
      beforeRestoreRecord.payload = beforeRestore.data
    }

    await backupRepository.addRecord(beforeRestoreRecord)
    await backupRepository.replaceBusinessData(data)

    const restoredConfig = Boolean(data.localStorage && Object.keys(data.localStorage).length > 0)
    if (restoredConfig) {
      await restoreLocalStorage(data.localStorage)
    }

    await recordAudit('INFO', 'Backup restaurado', {
      filename: beforeRestoreRecord.filename,
      scope: beforeRestoreRecord.scope,
      sizeBytes: beforeRestoreRecord.sizeBytes,
      mode: 'replace',
      fromRecordId,
    })

    return {
      success: true,
      mode: 'replace',
      count: Object.values(data.indexedDB).reduce(
        (sum, records) => sum + (Array.isArray(records) ? records.length : 0),
        0,
      ),
      storeCounts: buildStoreCounts(data),
      restoredConfig,
      preRestoreRecordId: beforeRestoreRecord.id,
    }
  }

  async function importBackup(file, options = {}) {
    const { mode = 'replace' } = options
    const { valid, errors, backup } = await validateBackup(file)
    if (!valid) throw new Error(errors.join('; '))
    if (mode !== 'replace') throw new Error(`Modo de restauración "${mode}" no soportado`)
    return applyData(backup.data)
  }

  async function restoreFromRecord(recordId) {
    const records = await backupRepository.getRecords()
    const record = records.find((entry) => entry.id === recordId)
    if (!record) throw new Error('Registro de backup no encontrado')
    if (!record.payload) {
      throw new Error('El respaldo no tiene datos guardados en el dispositivo; seleccione el archivo manualmente')
    }
    return applyData(record.payload, { fromRecordId: recordId })
  }

  async function exportBackup(options = {}) {
    const result = await createBackup(options)
    const record = { ...result.record }
    if (result.sizeBytes <= SMALL_PAYLOAD_LIMIT) record.payload = result.data
    await backupRepository.addRecord(record)

    await recordAudit('INFO', 'Backup creado', {
      filename: result.filename,
      scope: result.scope,
      sizeBytes: result.sizeBytes,
      mode: result.mode,
    })

    fileGateway.download(result.backup, result.filename)
    return { success: true, filename: result.filename, sizeBytes: result.sizeBytes }
  }

  async function shareBackup(options = {}) {
    const result = await createBackup(options)
    const record = { ...result.record }
    if (result.sizeBytes <= SMALL_PAYLOAD_LIMIT) record.payload = result.data
    await backupRepository.addRecord(record)

    await recordAudit('INFO', 'Backup compartido', {
      filename: result.filename,
      scope: result.scope,
      sizeBytes: result.sizeBytes,
      mode: result.mode,
    })

    const file = fileGateway.buildFile(result.backup, result.filename)
    const shared = file ? await fileGateway.share(file) : false
    if (!shared) fileGateway.download(result.backup, result.filename)

    return { success: true, shared, filename: result.filename, sizeBytes: result.sizeBytes }
  }

  async function createAutomaticSnapshot({ periodDate = previousDayDateKey() } = {}) {
    const result = await createBackup({ scope: SCOPE_COMPLETO, mode: MODE_AUTOMATICO })
    const record = { ...result.record, periodDate }
    if (result.sizeBytes <= SMALL_PAYLOAD_LIMIT) record.payload = result.data
    await backupRepository.addRecord(record)
    await cleanupAutoSnapshots(AUTO_BACKUP_RETENTION)

    await recordAudit('INFO', 'Backup automático creado', {
      periodDate,
      filename: result.filename,
      sizeBytes: result.sizeBytes,
      mode: MODE_AUTOMATICO,
    })

    return { ...result, record }
  }

  async function hasAutoBackupFor(periodDate) {
    const records = await backupRepository.getRecords()
    return records.some((record) => (
      record.mode === MODE_AUTOMATICO && record.periodDate === periodDate
    ))
  }

  async function cleanupAutoSnapshots(max = AUTO_BACKUP_RETENTION) {
    const records = await backupRepository.getRecords()
    const automaticRecords = records
      .filter((record) => record.mode === MODE_AUTOMATICO)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const recordsToDelete = automaticRecords.slice(max)
    for (const record of recordsToDelete) {
      await backupRepository.deleteRecord(record.id)
    }
    return recordsToDelete.length
  }

  async function runAutoBackupIfDue({ date = clock(), onStart = () => {} } = {}) {
    const periodDate = previousDayDateKey(date)
    if (await hasAutoBackupFor(periodDate)) {
      return { didRun: false, periodDate }
    }
    onStart()
    await createAutomaticSnapshot({ periodDate })
    return { didRun: true, periodDate }
  }

  function todayDateKey(date = clock()) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  }

  function previousDayDateKey(date = clock()) {
    const previousDay = new Date(date)
    previousDay.setDate(previousDay.getDate() - 1)
    return todayDateKey(previousDay)
  }

  function downloadBackup(backup, filename) {
    return fileGateway.download(backup, filename)
  }

  function buildBackupFile(backup, filename) {
    return fileGateway.buildFile(backup, filename)
  }

  return Object.freeze({
    SCOPE_COMPLETO,
    SCOPE_SOLO_DATOS,
    MODE_MANUAL,
    MODE_AUTOMATICO,
    AUTO_BACKUP_RETENTION,
    buildBackupId,
    buildBackupFilename,
    buildBackupFile,
    buildStoreCounts,
    cleanupAutoSnapshots,
    createAutomaticSnapshot,
    createBackup,
    downloadBackup,
    exportBackup,
    getBackupRecords: () => backupRepository.getRecords(),
    hasAutoBackupFor,
    importBackup,
    previewBackup,
    previousDayDateKey,
    restoreFromRecord,
    runAutoBackupIfDue,
    shareBackup,
    todayDateKey,
    validateBackup,
  })
}
