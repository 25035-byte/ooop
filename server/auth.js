import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { SPECIALTIES } from '../src/data/specialties.js'
import { HttpError } from './http.js'

const derive = promisify(scrypt)
const DAY = 86400000, TTL = 14 * DAY, COOKIE = 'optiplan_session'
const sha = (t) => createHash('sha256').update(t).digest('hex')
const clean = (email) => String(email ?? '').trim().toLowerCase()

async function hash(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) throw new HttpError(422, 'Le mot de passe doit avoir au moins 8 caractères')
  const sel = randomBytes(16).toString('hex')
  return { sel, empreinte: (await derive(password, sel, 64)).toString('hex') }
}
const check = async (password, u) => timingSafeEqual(await derive(String(password ?? ''), u.sel, 64), Buffer.from(u.empreinte, 'hex'))

const cookie = (req, value, age) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${/^(localhost|127\.)/.test(req.headers.host ?? '') ? '' : '; Secure'}`
const tokenOf = (req) => (req.headers.cookie ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)

const shape = (u, groups) => ({ id: u.id, name: u.nom, email: u.email, role: u.role, teacherId: u.enseignant_id ?? '', level: u.niveau, specialty: u.specialite, groupIds: groups.filter((g) => g.utilisateur_id === u.id).map((g) => g.groupe_id), active: !!u.actif, pending: !!u.en_attente, temporary: !!u.provisoire })

export async function currentUser(q, req) {
  const token = tokenOf(req)
  if (!token) return null
  const [[u]] = await q.query('SELECT u.* FROM connexions c JOIN utilisateurs u ON u.id = c.utilisateur_id WHERE c.jeton = ? AND c.expire > ? AND u.actif', [sha(token), Date.now()])
  if (!u) return null
  const [groups] = await q.query('SELECT * FROM utilisateur_groupes WHERE utilisateur_id = ?', [u.id])
  return shape(u, groups)
}
async function open(q, req, res, userId) {
  const token = randomBytes(32).toString('hex')
  await q.query('DELETE FROM connexions WHERE expire < ?', [Date.now()])
  await q.query('INSERT INTO connexions (jeton, utilisateur_id, expire) VALUES (?, ?, ?)', [sha(token), userId, Date.now() + TTL])
  res.setHeader('Set-Cookie', cookie(req, token, TTL / 1000))
}

/** État de connexion : utilisateur, comptes (administrateur seulement) et premier lancement. */
export async function session(q, req) {
  const user = await currentUser(q, req)
  if (!user) { const [[{ n }]] = await q.query('SELECT COUNT(*) AS n FROM utilisateurs'); return { user: null, accounts: [], needsSetup: !n } }
  if (user.role !== 'admin') return { user, accounts: [], needsSetup: false }
  const [rows] = await q.query('SELECT * FROM utilisateurs ORDER BY nom'), [groups] = await q.query('SELECT * FROM utilisateur_groupes')
  return { user, accounts: rows.map((u) => shape(u, groups)), needsSetup: false }
}

const person = ({ name, email }) => {
  const v = { nom: String(name ?? '').trim(), email: clean(email) }
  if (!v.nom || v.nom.length > 150 || v.email.length > 190 || !/^\S+@\S+\.\S+$/.test(v.email)) throw new HttpError(422, 'Nom et e-mail valides obligatoires')
  return v
}

const MAX_PENDING = 300

export const actions = {
  /** Inscription : le compte reste inutilisable tant qu'un administrateur ne l'a pas validé. */
  async register(q, body) {
    const p = person(body)
    if (!['etudiant', 'enseignant'].includes(body.role)) throw new HttpError(422, 'Choisissez Étudiant ou Enseignant')
    const student = body.role === 'etudiant'
    if (student && !(/^[LM][1-3]$/.test(body.level) && SPECIALTIES.some((s) => s.code === body.specialty))) throw new HttpError(422, 'Choisissez votre niveau et votre spécialité')
    if (!/\p{L}/u.test(body.password) || !/\d/.test(body.password)) throw new HttpError(422, 'Le mot de passe doit contenir des lettres et des chiffres')
    const h = await hash(body.password)
    const [[n]] = await q.query('SELECT COUNT(*) AS total, SUM(en_attente) AS attente FROM utilisateurs')
    if (!n.total) throw new HttpError(409, "L'administrateur doit d'abord créer son compte")
    if (n.attente >= MAX_PENDING) throw new HttpError(429, 'Trop de demandes en attente. Contactez la scolarité.')
    // E-mail déjà pris : même réponse, pour ne pas révéler qui possède un compte
    await q.query('INSERT INTO utilisateurs (id, nom, email, role, niveau, specialite, actif, en_attente, sel, empreinte) VALUES (?, ?, ?, ?, ?, ?, FALSE, TRUE, ?, ?)',
      [`u-${randomBytes(8).toString('hex')}`, p.nom, p.email, body.role, student ? body.level : '', student ? body.specialty : '', h.sel, h.empreinte]).catch((e) => { if (e.code !== 'ER_DUP_ENTRY') throw e })
  },
  async setup(q, body, req, res) {
    const p = person(body), h = await hash(body.password), id = `u-${randomBytes(8).toString('hex')}`
    // Une seule instruction : deux créations simultanées ne donnent pas deux administrateurs
    const [r] = await q.query("INSERT INTO utilisateurs (id, nom, email, role, sel, empreinte) SELECT ?, ?, ?, 'admin', ?, ? FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM (SELECT id FROM utilisateurs LIMIT 1) x)", [id, p.nom, p.email, h.sel, h.empreinte])
    if (!r.affectedRows) throw new HttpError(409, 'Un administrateur existe déjà')
    await open(q, req, res, id)
  },
  async login(q, body, req, res) {
    const [[u]] = await q.query('SELECT * FROM utilisateurs WHERE email = ?', [clean(body.email)])
    if (u && u.bloque_jusqua > Date.now()) throw new HttpError(429, 'Trop d’essais. Réessayez dans quelques minutes.')
    const ok = await check(body.password, u ?? { sel: '0'.repeat(32), empreinte: '0'.repeat(128) })
    if (!u || !ok) {
      if (u) await q.query('UPDATE utilisateurs SET bloque_jusqua = IF(echecs >= 4, ?, 0), echecs = IF(echecs >= 4, 0, echecs + 1) WHERE id = ?', [Date.now() + 300000, u.id])
      throw new HttpError(401, 'E-mail ou mot de passe incorrect')
    }
    if (u.en_attente) throw new HttpError(403, "Votre inscription attend la validation de l'administrateur.")
    if (!u.actif) throw new HttpError(403, "Ce compte est désactivé. Contactez l'administrateur.")
    await q.query('UPDATE utilisateurs SET echecs = 0, bloque_jusqua = 0 WHERE id = ?', [u.id])
    await open(q, req, res, u.id)
  },
  async logout(q, body, req, res) {
    await q.query('DELETE FROM connexions WHERE jeton = ?', [sha(tokenOf(req) ?? '')])
    res.setHeader('Set-Cookie', cookie(req, '', 0))
  },
  async password(q, body, req, res, user) {
    const [[u]] = await q.query('SELECT * FROM utilisateurs WHERE id = ?', [user.id])
    if (!(await check(body.current, u))) throw new HttpError(422, 'Le mot de passe actuel est incorrect')
    const h = await hash(body.next)
    await q.query('UPDATE utilisateurs SET sel = ?, empreinte = ?, provisoire = FALSE WHERE id = ?', [h.sel, h.empreinte, user.id])
    await q.query('DELETE FROM connexions WHERE utilisateur_id = ? AND jeton <> ?', [user.id, sha(tokenOf(req))])
  },
}

const lastAdmin = async (q, id) => { const [[{ n }]] = await q.query("SELECT COUNT(*) AS n FROM utilisateurs WHERE role = 'admin' AND actif AND id <> ?", [id]); return !n }

/** Gestion des comptes, réservée à l'administrateur. */
export const accountActions = {
  async save(q, b, user) {
    const p = person(b), id = b.id || `u-${randomBytes(8).toString('hex')}`
    const [[old]] = await q.query('SELECT * FROM utilisateurs WHERE id = ?', [id])
    if (b.id && !old) throw new HttpError(404, 'Compte introuvable')
    if (!['admin', 'scolarite', 'enseignant', 'etudiant'].includes(b.role)) throw new HttpError(422, 'Rôle inconnu')
    if (old?.role === 'admin' && b.role !== 'admin' && (id === user.id || await lastAdmin(q, id))) throw new HttpError(422, 'Il faut garder un administrateur')
    const [[taken]] = await q.query('SELECT id FROM utilisateurs WHERE email = ? AND id <> ?', [p.email, id])
    if (taken) throw new HttpError(409, 'Un compte utilise déjà cet e-mail')
    if (!old && !b.password) throw new HttpError(422, 'Mot de passe obligatoire')
    const student = b.role === 'etudiant'
    const row = [p.nom, p.email, b.role, b.role === 'enseignant' ? b.teacherId ?? '' : '', student ? b.level ?? '' : '', student ? b.specialty ?? '' : '']
    const h = b.password && await hash(b.password)
    if (old) await q.query('UPDATE utilisateurs SET nom = ?, email = ?, role = ?, enseignant_id = (SELECT id FROM enseignants WHERE id = ?), niveau = ?, specialite = ? WHERE id = ?', [...row, id])
    else await q.query('INSERT INTO utilisateurs (id, nom, email, role, enseignant_id, niveau, specialite, provisoire, sel, empreinte) VALUES (?, ?, ?, ?, (SELECT id FROM enseignants WHERE id = ?), ?, ?, TRUE, ?, ?)', [id, ...row, h.sel, h.empreinte])
    if (old && h) {
      await q.query('UPDATE utilisateurs SET sel = ?, empreinte = ?, provisoire = ?, echecs = 0, bloque_jusqua = 0 WHERE id = ?', [h.sel, h.empreinte, id !== user.id, id])
      if (id !== user.id) await q.query('DELETE FROM connexions WHERE utilisateur_id = ?', [id])
    }
    // Enregistrer une inscription en attente la valide
    if (old?.en_attente) await q.query('UPDATE utilisateurs SET actif = TRUE, en_attente = FALSE WHERE id = ?', [id])
    await q.query('DELETE FROM utilisateur_groupes WHERE utilisateur_id = ?', [id])
    if (student && b.groupIds?.length) await q.query('INSERT INTO utilisateur_groupes (utilisateur_id, groupe_id) SELECT ?, id FROM groupes WHERE id IN (?)', [id, b.groupIds])
  },
  async active(q, b) {
    if (!b.active && await lastAdmin(q, b.id)) throw new HttpError(422, 'Il faut garder un administrateur')
    await q.query('UPDATE utilisateurs SET actif = ? WHERE id = ? AND NOT en_attente', [!!b.active, b.id])
    if (!b.active) await q.query('DELETE FROM connexions WHERE utilisateur_id = ?', [b.id])
  },
  async remove(q, b, user) {
    if (b.id === user.id || await lastAdmin(q, b.id)) throw new HttpError(422, 'Ce compte ne peut pas être supprimé')
    // Les devoirs personnels d'un étudiant partent avec son compte
    await q.query('DELETE FROM devoirs WHERE personnel AND auteur_id = ?', [b.id])
    await q.query('DELETE FROM utilisateurs WHERE id = ?', [b.id])
  },
}
