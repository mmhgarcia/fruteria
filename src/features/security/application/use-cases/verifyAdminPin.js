const HASHED_PIN_PATTERN = /^[0-9a-f]{64}$/i

export function createHashAdminPin({ pinHasher }) {
  return function hashAdminPin(pin) {
    return pin ? pinHasher.hash(pin) : Promise.resolve('')
  }
}

export function createVerifyAdminPin({ pinHasher }) {
  return async function verifyAdminPin(storedPin, enteredPin) {
    if (typeof storedPin !== 'string' || typeof enteredPin !== 'string' || !enteredPin) {
      return { valid: false, upgradedPin: null }
    }

    if (!HASHED_PIN_PATTERN.test(storedPin)) {
      if (enteredPin !== storedPin) return { valid: false, upgradedPin: null }
      return {
        valid: true,
        upgradedPin: await pinHasher.hash(enteredPin),
      }
    }

    const enteredHash = await pinHasher.hash(enteredPin)
    return {
      valid: enteredHash.toLowerCase() === storedPin.toLowerCase(),
      upgradedPin: null,
    }
  }
}
