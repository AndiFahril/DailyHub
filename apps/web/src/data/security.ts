const encoder = new TextEncoder()
function encode(bytes: Uint8Array) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(s)
}
function decode(s: string) {
  return Uint8Array.from(atob(s), (x) => x.charCodeAt(0))
}
const salt = () => crypto.getRandomValues(new Uint8Array(16))
async function key(password: string, s: Uint8Array<ArrayBuffer>) {
  const k = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  return crypto.subtle.deriveBits(
    { name: 'PBKDF2', iterations: 600000, hash: 'SHA-256', salt: s },
    k,
    256,
  )
}
export async function pinHash(pin: string, s = encode(salt())) {
  return s + '.' + encode(new Uint8Array(await key(pin, decode(s))))
}
export async function encrypt(text: string, password: string) {
  const s = salt(),
    iv = crypto.getRandomValues(new Uint8Array(12))
  const k = await crypto.subtle.importKey('raw', await key(password, s), 'AES-GCM', false, ['encrypt'])
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, encoder.encode(text))
  return JSON.stringify({
    format: 'LL-AES-1',
    salt: encode(s),
    iv: encode(iv),
    payload: encode(new Uint8Array(encrypted)),
  })
}
export async function decrypt(pack: { salt: string; iv: string; payload: string }, password: string) {
  try {
    const k = await crypto.subtle.importKey(
      'raw',
      await key(password, decode(pack.salt)),
      'AES-GCM',
      false,
      ['decrypt'],
    )
    return new TextDecoder().decode(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(pack.iv) }, k, decode(pack.payload)),
    )
  } catch {
    throw Error('Kata sandi salah atau cadangan rusak.')
  }
}
