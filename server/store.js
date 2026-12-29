import { canAddHomework, canEditHomework, canSeeHomework, isStaff } from '../src/utils/access.js'
import { transaction } from './db.js'
import { HttpError } from './http.js'

/**
 * Correspondance entre les collections de l'interface et les tables.
 * Types : text, num (vide = NULL), json, date (vide = NULL), bool, ref:table (référence facultative : NULL si l'élément n'existe plus), id (référence obligatoire).
 * links : listes de références enregistrées dans une table de liaison.
 */
const C = {
  teachers: { table: 'enseignants', cols: { name: ['nom'], grade: ['grade'], department: ['departement'], maxHours: ['heures_max', 'num'], unavailable: ['indisponibilites', 'json'], email: ['email'], phone: ['telephone'] } },
  rooms: { table: 'salles', cols: { name: ['nom'], type: ['type'], capacity: ['capacite', 'num'], building: ['batiment'], equipment: ['equipements', 'json'], status: ['statut'], unavailable: ['indisponibilites', 'json'] } },
  groups: { table: 'groupes', cols: { name: ['nom'], level: ['niveau'], students: ['effectif', 'num'] } },
  periods: { table: 'plages', cols: { name: ['code'], start: ['debut'], end: ['fin'] } },
  students: { table: 'etudiants', cols: { code: ['matricule'], name: ['nom'], email: ['email'], groupId: ['groupe_id', 'ref:groupes'] } },
  subjects: { table: 'matieres', cols: { code: ['code'], name: ['intitule'], level: ['niveau'], teacherId: ['enseignant_id', 'ref:enseignants'], weeklyHours: ['heures_semaine', 'num'] },
    links: { specialties: ['matiere_specialites', 'matiere_id', 'specialite', 'specialites', 'code'], groupIds: ['matiere_groupes', 'matiere_id', 'groupe_id', 'groupes', 'id'] } },
  sessions: { table: 'seances', cols: { year: ['annee'], week: ['semaine', 'date'], skip: ['semaines_exclues', 'json'], origin: ['origine'], day: ['jour', 'num'], slot: ['plage_id', 'id'], type: ['type'], note: ['note'], subjectId: ['matiere_id', 'id'], teacherId: ['enseignant_id', 'ref:enseignants'], roomId: ['salle_id', 'ref:salles'] },
    links: { groupIds: ['seance_groupes', 'seance_id', 'groupe_id', 'groupes', 'id'] } },
  homework: { table: 'devoirs', cols: { subjectId: ['matiere_id', 'id'], title: ['titre'], description: ['description'], level: ['niveau'], type: ['type'], published: ['date_publication', 'date'], due: ['date_limite', 'date'], start: ['heure_debut'], end: ['heure_fin'], personal: ['personnel', 'bool'], authorId: ['auteur_id', 'ref:utilisateurs'] },
    links: { specialties: ['devoir_specialites', 'devoir_id', 'specialite', 'specialites', 'code'], groupIds: ['devoir_groupes', 'devoir_id', 'groupe_id', 'groupes', 'id'] } },
  activities: { table: 'activites', cols: { type: ['type'], text: ['texte'], at: ['moment'] } },
}
/** Les éléments cités par d'autres sont enregistrés en premier et supprimés en dernier. */
const ORDER = ['teachers', 'rooms', 'groups', 'periods', 'students', 'subjects', 'sessions', 'homework', 'activities']

const decode = (type, v) => (type === 'json' ? (typeof v === 'string' ? JSON.parse(v) : v) ?? [] : type === 'bool' ? !!v : type === 'num' ? v : v ?? '')
const encode = (type, v) => (type === 'json' ? JSON.stringify(v ?? []) : type === 'bool' ? (v ? 1 : 0) : type === 'num' ? (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v)) : type === 'date' ? v || null : String(v ?? ''))

async function loadAll(q, name) {
  const { table, cols, links = {} } = C[name]
  const [rows] = await q.query(`SELECT * FROM ${table}`)
  const out = rows.map((r) => ({ id: r.id, ...Object.fromEntries(Object.entries(cols).map(([k, [c, t]]) => [k, decode(t, r[c])])), ...Object.fromEntries(Object.keys(links).map((k) => [k, []])) }))
  const byId = new Map(out.map((x) => [x.id, x]))
  for (const [field, [link, own, other]] of Object.entries(links)) {
    const [pairs] = await q.query(`SELECT ${own} AS a, ${other} AS b FROM ${link}`)
    pairs.forEach((p) => byId.get(p.a)?.[field].push(p.b))
  }
  return out
}

/** Toutes les données que cet utilisateur a le droit de voir. */
export async function readData(q, user) {
  const d = {}
  for (const name of ORDER) d[name] = await loadAll(q, name)
  const [marks] = await q.query('SELECT seance_id, semaine FROM realisations')
  const [status] = await q.query('SELECT devoir_id, statut FROM devoir_statuts WHERE utilisateur_id = ?', [user.id])
  const [params] = await q.query('SELECT cle, valeur FROM parametres')
  d.realised = Object.fromEntries(marks.map((m) => [`${m.seance_id}@${m.semaine}`, 1]))
  d.progress = Object.fromEntries(status.map((s) => [`${s.devoir_id}@${user.id}`, s.statut]))
  const param = Object.fromEntries(params.map((p) => [p.cle, typeof p.valeur === 'string' ? JSON.parse(p.valeur) : p.valeur]))
  d.imports = param.imports ?? []
  d.fresh = !param.imports
  d.activities.sort((a, b) => b.at.localeCompare(a.at)).splice(40)
  const subject = new Map(d.subjects.map((s) => [s.id, s]))
  d.homework = d.homework.filter((h) => canSeeHomework(user, h, subject.get(h.subjectId), d.sessions))
  if (!isStaff(user)) {
    d.students = []; d.activities = []
    d.teachers = d.teachers.map((t) => (t.id === user.teacherId ? t : { ...t, email: '', phone: '' }))
    const mine = new Set(d.sessions.filter((s) => s.teacherId === user.teacherId).map((s) => s.id))
    d.realised = user.role === 'enseignant' ? Object.fromEntries(Object.entries(d.realised).filter(([k]) => mine.has(k.split('@')[0]))) : {}
  }
  return d
}

async function upsert(q, name, rows) {
  if (!rows.length) return
  const { table, cols, links = {} } = C[name], defs = Object.entries(cols)
  if (name === 'subjects') {
    const [same] = await q.query('SELECT id, code FROM matieres WHERE code IN (?)', [rows.map((r) => String(r.code))])
    const clash = rows.find((r) => same.some((s) => s.id !== r.id && s.code.toLowerCase() === String(r.code).toLowerCase()))
    if (clash) throw new HttpError(409, `La matière ${clash.code} existe déjà`)
  }
  const place = defs.map(([, [, t]]) => (t?.startsWith('ref:') ? `(SELECT id FROM ${t.slice(4)} WHERE id = ?)` : '?')).join(', ')
  const values = rows.flatMap((r) => [String(r.id), ...defs.map(([k, [, t]]) => encode(t, r[k]))])
  await q.query(`INSERT INTO ${table} (id, ${defs.map(([, [c]]) => c).join(', ')}) VALUES ${rows.map(() => `(?, ${place})`).join(', ')} ON DUPLICATE KEY UPDATE ${defs.map(([, [c]]) => `${c} = VALUES(${c})`).join(', ')}`, values)
  for (const [field, [link, own, other, target, key]] of Object.entries(links)) {
    await q.query(`DELETE FROM ${link} WHERE ${own} IN (?)`, [rows.map((r) => r.id)])
    const pairs = rows.flatMap((r) => [...new Set(r[field] ?? [])].map((v) => [r.id, v]))
    if (!pairs.length) continue
    const [known] = await q.query(`SELECT ${key} AS k FROM ${target}`), ok = new Set(known.map((x) => x.k))
    const good = pairs.filter((p) => ok.has(p[1]))
    if (good.length) await q.query(`INSERT INTO ${link} (${own}, ${other}) VALUES ?`, [good])
  }
}

export const HOMEWORK_TYPES = ['TP', 'TD', 'Exercice', 'Projet', 'Recherche', 'Devoir surveillé']
const isDate = (v) => { const d = /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`); return !!d && !Number.isNaN(+d) && d.toISOString().startsWith(v) }

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
/** Contrôle complet d'un devoir avant enregistrement. */
function checkHomework(h, user, subject, old, sessions, trusted) {
  const no = (m) => { throw new HttpError(422, m) }
  if (!subject) no('La matière du devoir n’existe pas')
  if (old ? !canEditHomework(user, old, subject, sessions) : !canAddHomework(user, subject, sessions)) throw new HttpError(403, 'Vous ne pouvez pas modifier ce devoir')
  const title = String(h.title ?? '').trim()
  if (!title || title.length > 190) no('Le titre du devoir est obligatoire (190 caractères au plus)')
  // Un ancien devoir sans type peut être transféré tel quel par l'administration
  if (!HOMEWORK_TYPES.includes(h.type) && !(trusted && !h.type)) no('Type de devoir inconnu')
  if (!isDate(h.due)) no('La date limite est obligatoire')
  if (h.published && !isDate(h.published)) no('Date de publication invalide')
  if (h.published && h.published > h.due) no('La date limite doit suivre la publication')
  const exam = h.type === 'Devoir surveillé'
  if (exam && !(TIME.test(h.start) && TIME.test(h.end) && h.start < h.end)) no('Les heures du devoir surveillé sont incorrectes')
  const student = user.role === 'etudiant'
  const specialties = student ? [user.specialty] : (h.specialties ?? []).filter((s) => subject.specialties.includes(s))
  if (!specialties.length) no('Choisissez au moins une spécialité de la matière')
  return { ...h, title, start: exam ? h.start : '', end: exam ? h.end : '', level: subject.level, specialties, groupIds: student ? [] : h.groupIds ?? [], personal: old ? old.personal : student, authorId: old ? old.authorId : trusted && !h.authorId ? '' : user.id }
}

/** Enregistre les changements envoyés par l'interface, en une seule transaction. */
export const applyChanges = (user, changes) => transaction(async (q) => {
  const staff = isStaff(user)
  const list = (name, kind) => { const l = changes[name]?.[kind] ?? []; if (!Array.isArray(l) || l.length > 5000) throw new HttpError(400, 'Données invalides'); return l }
  const names = Object.keys(changes)
  const allowed = staff ? [...ORDER, 'realised', 'progress', 'imports'] : user.role === 'enseignant' ? ['teachers', 'realised', 'homework', 'progress'] : ['homework', 'progress']
  if (names.some((n) => !allowed.includes(n))) throw new HttpError(403, 'Action non autorisée pour ce compte')

  for (const name of ORDER) {
    let rows = list(name, 'upsert')
    if (!rows.length) continue
    if (name === 'teachers' && !staff) {
      // L'enseignant ne règle que ses propres disponibilités
      if (rows.some((r) => r.id !== user.teacherId)) throw new HttpError(403, 'Vous ne pouvez modifier que vos disponibilités')
      await q.query('UPDATE enseignants SET indisponibilites = ? WHERE id = ?', [JSON.stringify(rows[0].unavailable ?? []), user.teacherId])
      continue
    }
    if (name === 'homework') {
      const subjects = new Map((await loadAll(q, 'subjects')).map((s) => [s.id, s])), sessions = await loadAll(q, 'sessions'), old = new Map((await loadAll(q, 'homework')).map((h) => [h.id, h]))
      rows = rows.map((h) => checkHomework(h, user, subjects.get(h.subjectId), old.get(h.id), sessions, staff))
    }
    await upsert(q, name, rows)
  }
  for (const name of [...ORDER].reverse()) {
    const ids = list(name, 'delete')
    if (!ids.length) continue
    if (!staff && name !== 'homework') throw new HttpError(403, 'Suppression non autorisée')
    if (name === 'homework') {
      const subjects = new Map((await loadAll(q, 'subjects')).map((s) => [s.id, s])), sessions = await loadAll(q, 'sessions')
      if ((await loadAll(q, 'homework')).some((h) => ids.includes(h.id) && !canEditHomework(user, h, subjects.get(h.subjectId), sessions))) throw new HttpError(403, 'Vous ne pouvez pas supprimer ce devoir')
    }
    await q.query(`DELETE FROM ${C[name].table} WHERE id IN (?)`, [ids])
  }

  // Séances réalisées : « séance@lundi »
  const marks = [...list('realised', 'upsert').map((r) => [r.id, 1]), ...list('realised', 'delete').map((id) => [id, 0])]
  if (marks.length) {
    const [rows] = await q.query('SELECT id, enseignant_id FROM seances WHERE id IN (?)', [marks.map(([k]) => k.split('@')[0])])
    const owner = new Map(rows.map((r) => [r.id, r.enseignant_id]))
    for (const [k, on] of marks) {
      const [id, week] = k.split('@')
      if (!owner.has(id) || !isDate(week)) continue
      if (!staff && (owner.get(id) !== user.teacherId || week > new Date().toISOString().slice(0, 10))) throw new HttpError(403, 'Vous ne pouvez noter que vos séances passées ou de la semaine')
      await q.query(on ? 'INSERT IGNORE INTO realisations (seance_id, semaine) VALUES (?, ?)' : 'DELETE FROM realisations WHERE seance_id = ? AND semaine = ?', [id, week])
    }
  }
  // Statut personnel de chaque devoir : « devoir@utilisateur »
  for (const r of list('progress', 'upsert')) {
    const [id, who] = r.id.split('@')
    if (who !== user.id || !['todo', 'doing', 'done'].includes(r.value)) throw new HttpError(403, 'Statut invalide')
    await q.query('INSERT INTO devoir_statuts (devoir_id, utilisateur_id, statut) SELECT id, ?, ? FROM devoirs WHERE id = ? ON DUPLICATE KEY UPDATE statut = VALUES(statut)', [user.id, r.value, id])
  }
  for (const k of list('progress', 'delete')) await q.query('DELETE FROM devoir_statuts WHERE devoir_id = ? AND utilisateur_id = ?', [k.split('@')[0], user.id])
  for (const r of list('imports', 'upsert')) await q.query("INSERT INTO parametres (cle, valeur) VALUES ('imports', ?) ON DUPLICATE KEY UPDATE valeur = VALUES(valeur)", [JSON.stringify(r.value)])
  return { ok: true }
})
