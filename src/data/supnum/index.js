import { SPECIALTIES } from '../specialties'
import semaine12 from './semaine-12'

/**
 * Emplois du temps officiels de SupNum, un fichier par semaine.
 * Pour ajouter une semaine : créer semaine-13.js sur le même modèle et l'ajouter à cette liste.
 * Elle sera installée au prochain chargement, sans toucher aux données déjà enregistrées.
 */
export const OFFICIAL_WEEKS = [semaine12]
/** Numéro donné par SupNum à une semaine, par date du lundi. */
export const WEEK_NUMBERS = Object.fromEntries(OFFICIAL_WEEKS.map((w) => [w.key, w.number]))

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const same = (a, b) => slug(a) === slug(b)

/**
 * Ajoute une semaine officielle à une base { teachers, rooms, groups, subjects, sessions }.
 * Un élément déjà présent (même nom, ou même code pour une matière) est réutilisé.
 * Ce que le document ne donne pas (capacité, effectif, grade, e-mail…) reste vide.
 */
export function addWeek(base, w) {
  const db = Object.fromEntries(Object.entries(base).map(([k, l]) => [k, [...l]]))
  const find = (col, name, make) => {
    let x = db[col].find((y) => same(y.name, name) && (col !== 'groups' || y.level === w.level))
    if (!x) db[col].push(x = { name, ...make })
    return x.id
  }
  const teacher = (name) => find('teachers', name, { id: `sn-t-${slug(name)}`, grade: '', department: '', maxHours: null, unavailable: [], email: '', phone: '' })
  const room = (name) => find('rooms', name, { id: `sn-r-${slug(name)}`, type: name === 'En ligne' ? 'En ligne' : name.startsWith('Lab') ? 'Laboratoire' : 'Salle de cours', capacity: null, building: '', equipment: [], status: 'Disponible', unavailable: [] })
  const group = (name) => find('groups', name, { id: `sn-g-${slug(`${w.level} ${name}`)}`, level: w.level, students: null })

  const rows = []
  let day, slot
  for (const line of w.rows.trim().split('\n')) {
    const cols = line.split('|').map((c) => c.trim())
    if (cols.length === 1) { const [d, p] = line.split(' '); day = DAYS.indexOf(d); slot = p; continue }
    const [code, type] = cols[0].split(' ')
    rows.push({ day, slot, code, type, groupIds: cols[1].split(' ').map(group), roomId: room(cols[2]), teacherId: teacher(cols[3]) })
  }
  const ids = {}
  for (const [code, [name, scope]] of Object.entries(w.subjects)) {
    const own = rows.filter((r) => r.code === code)
    const groupIds = [...new Set(own.flatMap((r) => r.groupIds))], teachers = [...new Set(own.map((r) => r.teacherId))]
    const i = db.subjects.findIndex((s) => same(s.code, code))
    if (i >= 0) db.subjects[i] = { ...db.subjects[i], groupIds: [...new Set([...db.subjects[i].groupIds, ...groupIds])] }
    else db.subjects.push({ id: `sn-s-${slug(code)}`, code, name, level: w.level, specialties: scope === 'TC' ? SPECIALTIES.map((s) => s.code) : [scope], teacherId: teachers.length === 1 ? teachers[0] : '', weeklyHours: null, groupIds })
    ids[code] = db.subjects[i >= 0 ? i : db.subjects.length - 1].id
  }
  db.sessions.push(...rows.map(({ code, ...r }, i) => ({ id: `sn-${w.key}-${w.level}-${w.specialty}-${i + 1}`, year: w.year, week: w.key, skip: [], origin: '', note: '', subjectId: ids[code], ...r })))
  return db
}

export const buildOfficial = () => OFFICIAL_WEEKS.reduce(addWeek, { teachers: [], rooms: [], groups: [], subjects: [], sessions: [] })
