function serialize(value) {
  return typeof value === 'string' ? value : JSON.stringify(value)
}

export function createBackupLocalStorageRepository() {
  return {
    readPersistent(keys) {
      if (typeof localStorage === 'undefined') return {}
      const values = {}
      for (const key of keys) {
        const raw = localStorage.getItem(key)
        if (raw !== null) {
          try {
            values[key] = JSON.parse(raw)
          } catch {
            values[key] = raw
          }
        }
      }
      return values
    },
    restore(values) {
      if (typeof localStorage === 'undefined') return
      for (const [key, value] of Object.entries(values || {})) {
        localStorage.setItem(key, serialize(value))
      }
    },
    getItem(key) {
      if (typeof localStorage === 'undefined') return null
      return localStorage.getItem(key)
    },
    setItem(key, value) {
      if (typeof localStorage === 'undefined') return
      localStorage.setItem(key, value)
    },
  }
}
