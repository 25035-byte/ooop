import { accountActions, actions, currentUser, session } from './auth.js'
import { db, isConfigured } from './db.js'
import { HttpError, readBody } from './http.js'
import { applyChanges, readData } from './store.js'

/**
 * API d'OptiPlan : GET health, session, data ; POST setup, register, login, logout, password, accounts/save|active|remove, sync.
 * Sans base configurée, health répond { configured: false } et l'interface garde ses données dans le navigateur.
 */
export async function handle(req, res) {
  const send = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)) }
  try {
    const url = new URL(req.url, 'http://api')
    const route = (url.searchParams.get('route') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/\/$/, '')
    if (!isConfigured()) return route === 'health' ? send(200, { app: 'optiplan', configured: false }) : send(503, { error: 'Base de données non configurée' })
    const q = await db()
    if (route === 'health') return send(200, { app: 'optiplan', configured: true })
    const body = await readBody(req), get = req.method === 'GET'
    if (get && route === 'session') return send(200, await session(q, req))
    if (!get && ['setup', 'register', 'login'].includes(route)) { await actions[route](q, body, req, res); return send(200, { ok: true }) }
    const user = await currentUser(q, req)
    if (!user) throw new HttpError(401, 'Connectez-vous pour continuer')
    if (!get && ['logout', 'password'].includes(route)) { await actions[route](q, body, req, res, user); return send(200, { ok: true }) }
    if (user.temporary) throw new HttpError(403, 'Choisissez d’abord votre mot de passe')
    if (get && route === 'data') return send(200, await readData(q, user))
    if (!get && route === 'sync') return send(200, await applyChanges(user, body.changes ?? {}))
    const [area, action] = route.split('/')
    if (!get && area === 'accounts' && Object.hasOwn(accountActions, action)) {
      if (user.role !== 'admin') throw new HttpError(403, "Réservé à l'administrateur")
      await accountActions[action](q, body, user)
      return send(200, await session(q, req))
    }
    throw new HttpError(404, 'Adresse inconnue')
  } catch (e) {
    if (e instanceof HttpError) return send(e.status, { error: e.message })
    console.error(e.code ?? '', e.sqlMessage ?? e.stack)
    send(500, { app: 'optiplan', configured: isConfigured(), error: ['ER_NO_REFERENCED_ROW_2', 'ER_BAD_NULL_ERROR'].includes(e.code) ? 'Un élément lié n’existe plus. Actualisez la page.' : 'Le serveur ou la base de données ne répond pas correctement' })
  }
}
