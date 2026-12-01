/**
 * @typedef {object} BackupFileGateway
 * @property {(backup: object, filename: string) => void} download
 * @property {(backup: object, filename: string) => File|null} buildFile
 * @property {(file: File) => Promise<boolean>} share
 */

export {}
