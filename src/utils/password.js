// Les mots de passe ne sont jamais enregistrés en clair : seule l'empreinte PBKDF2 est conservée.
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, key, 256))
}
export async function hashPassword(password) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await derive(password, salt) }
}
export const checkPassword = async (password, { salt, hash }) => (await derive(password, salt)) === hash

/** Mot de passe provisoire lisible, sans caractères ambigus (0/O, 1/l). */
export function randomPassword(length = 10) {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  return [...crypto.getRandomValues(new Uint32Array(length))].map((n) => chars[n % chars.length]).join('')
}
export const PASSWORD_RULE = { minLength: { value: 8, message: 'Au moins 8 caractères' } }
/** Inscription : lettres et chiffres obligatoires, comme sur le serveur. */
export const strongPassword = (v) => (/\p{L}/u.test(v) && /\d/.test(v)) || 'Ajoutez des lettres et des chiffres'
