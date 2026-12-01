export function downloadBackup(backup, filename) {
  if (typeof document === 'undefined') return
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function buildBackupFile(backup, filename) {
  if (typeof File === 'undefined') return null
  return new File([JSON.stringify(backup, null, 2)], filename, { type: 'application/json' })
}

async function shareFile(file) {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false
  try {
    if (navigator.canShare && !navigator.canShare({ files: [file] })) return false
    await navigator.share({ files: [file], title: 'Backup Frutería POS' })
    return true
  } catch {
    return false
  }
}

export function createBrowserBackupFileGateway() {
  return {
    download: downloadBackup,
    buildFile: buildBackupFile,
    share: shareFile,
  }
}
