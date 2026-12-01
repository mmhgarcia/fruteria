export async function hashPinWithWebCrypto(pin) {
  if (typeof pin !== 'string') {
    throw new Error('El PIN debe ser texto')
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error('El navegador no ofrece cifrado seguro para proteger el PIN')
  }

  const data = new TextEncoder().encode(pin)
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export function createWebCryptoPinHasher() {
  return { hash: hashPinWithWebCrypto }
}
