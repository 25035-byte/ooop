export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

/** Corps JSON : déjà lu par Vercel, sinon lu ici. */
export async function readBody(req) {
  if (req.method !== 'POST') return {}
  if (!String(req.headers['content-type']).startsWith('application/json')) throw new HttpError(415, 'Format non accepté')
  // Une page d'un autre site ne peut pas agir au nom de l'utilisateur
  const origin = req.headers.origin
  if (origin && new URL(origin).host !== (req.headers['x-forwarded-host'] ?? req.headers.host)) throw new HttpError(403, 'Origine refusée')
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}
  let text = ''
  for await (const part of req) { text += part; if (text.length > 4e6) throw new HttpError(413, 'Envoi trop volumineux') }
  try { return JSON.parse(text || '{}') } catch { throw new HttpError(400, 'JSON invalide') }
}
