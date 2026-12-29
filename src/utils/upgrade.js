import { SPECIALTIES } from '../data/specialties'
import { OFFICIAL_WEEKS, addWeek } from '../data/supnum'

const ALL = SPECIALTIES.map((s) => s.code)
// Anciens intitulés de spécialité
const OLD_TRACKS = { "Développement des systèmes d'information": ['DSI'], 'Réseaux, systèmes et sécurité': ['RSS'], 'Communication numérique et multimédia': ['DWM'] }

/**
 * Règle : une matière a un seul niveau et une ou plusieurs spécialités.
 * Une ancienne matière utilisée dans plusieurs niveaux devient une matière par niveau ; ses séances suivent leur groupe.
 */
export function splitByLevel({ subjects, sessions, groups }) {
  const levelOf = Object.fromEntries(groups.map((g) => [g.id, g.level]))
  const codes = new Set(subjects.map((s) => s.code.toUpperCase()))
  const moved = {} // « matière@niveau » → identifiant de la nouvelle matière
  const newCode = (code, level) => {
    // MAT101 en L2 devient MAT201 si ce code est libre, sinon MAT101-L2
    const guess = /^L\d$/.test(level) ? code.replace(/\d/, level[1]) : code
    let next = codes.has(guess.toUpperCase()) ? `${code}-${level}` : guess
    for (let n = 2; codes.has(next.toUpperCase()); n++) next = `${code}-${level}-${n}`
    codes.add(next.toUpperCase())
    return next
  }
  const next = subjects.flatMap(({ track, ...s }) => {
    if (s.level !== undefined) return [s]
    const groupIds = s.groupIds ?? []
    const used = [...groupIds, ...sessions.filter((x) => x.subjectId === s.id).map((x) => x.groupId)].map((id) => levelOf[id]).filter(Boolean)
    const levels = [...new Set(used)].sort()
    const main = levels.find((l) => l === `L${s.code.match(/\d/)?.[0]}`) ?? levels[0] ?? ''
    const base = { ...s, specialties: s.specialties ?? OLD_TRACKS[track] ?? ALL }
    return [main, ...levels.filter((l) => l !== main)].map((level) => {
      const own = groupIds.filter((id) => levelOf[id] === level)
      if (level === main) return { ...base, level, groupIds: own }
      moved[`${s.id}@${level}`] = `${s.id}-${level}`
      return { ...base, id: `${s.id}-${level}`, code: newCode(s.code, level), level, groupIds: own }
    })
  })
  return { subjects: next, sessions: sessions.map((x) => ({ ...x, subjectId: moved[`${x.subjectId}@${levelOf[x.groupId]}`] ?? x.subjectId })) }
}

/** Anciennes séances : un seul groupe (groupId) et type « Cours ». */
const modernise = ({ groupId, ...s }) => ({ ...s, groupIds: s.groupIds ?? (groupId ? [groupId] : []), type: s.type === 'Cours' ? 'CM' : s.type })

/**
 * Retire les données fictives d'origine (identifiants t1, r1, g1, s1…).
 * Tout ce que l'utilisateur a créé est gardé, avec les éléments dont il a besoin.
 */
export function withoutDemo(db, accounts = []) {
  const demo = (p) => (id) => new RegExp(`^${p}\\d+(-L\\d)?$`).test(id)
  const demoSession = (id) => /^\d\d-g\d+-\d+$/.test(id ?? '')
  const sessions = db.sessions.filter((s) => !demoSession(s.id) && !demoSession(s.origin))
  const students = db.students.filter((s) => !demo('e')(s.id))
  const used = (field) => new Set(sessions.flatMap((s) => s[field]))
  const subjects = db.subjects.filter((s) => !demo('s')(s.id) || used('subjectId').has(s.id))
  const groupIds = new Set([...used('groupIds'), ...students.map((s) => s.groupId), ...subjects.filter((s) => !demo('s')(s.id)).flatMap((s) => s.groupIds)])
  const groups = db.groups.filter((g) => !demo('g')(g.id) || groupIds.has(g.id))
  const teacherIds = new Set([...used('teacherId'), ...subjects.map((s) => s.teacherId), ...accounts.map((a) => a.teacherId)])
  const left = new Set(groups.map((g) => g.id))
  return {
    sessions, students, groups,
    subjects: subjects.map((s) => ({ ...s, groupIds: s.groupIds.filter((id) => left.has(id)) })),
    teachers: db.teachers.filter((t) => !demo('t')(t.id) || teacherIds.has(t.id)),
    rooms: db.rooms.filter((r) => !demo('r')(r.id) || used('roomId').has(r.id)),
  }
}

const COLS = ['teachers', 'rooms', 'groups', 'subjects', 'sessions', 'students']

/**
 * Met à niveau les données déjà enregistrées dans ce navigateur, puis installe les semaines
 * officielles qui n'y sont pas encore. Les données fictives retirées restent dans « optiplan:sauvegarde ».
 */
export function upgradeStorage() {
  try {
    const read = (k) => JSON.parse(localStorage.getItem(`optiplan:${k}`))
    const write = (k, v) => localStorage.setItem(`optiplan:${k}`, JSON.stringify(v))
    let db = Object.fromEntries(COLS.map((k) => [k, read(k) ?? []]))
    if (!read('subjects')) return // premier lancement : les données de départ suffisent
    const imports = read('imports')
    const missing = OFFICIAL_WEEKS.filter((w) => !imports?.includes(w.key))
    if (!missing.length) return
    if (!imports) {
      write('sauvegarde', db)
      if (db.subjects.some((s) => s.level === undefined)) db = { ...db, ...splitByLevel(db) }
      db = withoutDemo({ ...db, sessions: db.sessions.map(modernise) }, read('auth:accounts') ?? [])
      write('activities', (read('activities') ?? []).filter((a) => !/^a\d+$/.test(a.id)))
    }
    const { students, ...rest } = db
    const next = { ...missing.reduce(addWeek, rest), students }
    COLS.forEach((k) => write(k, next[k]))
    write('imports', [...(imports ?? []), ...missing.map((w) => w.key)])
  } catch (e) { console.warn('Mise à niveau des données impossible', e) }
}
