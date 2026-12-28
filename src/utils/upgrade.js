import { SPECIALTIES } from '../data/specialties'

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

/** Convertit une seule fois les matières déjà enregistrées dans ce navigateur, avec leurs séances. */
export function upgradeStorage() {
  try {
    const read = (k) => JSON.parse(localStorage.getItem(`optiplan:${k}`))
    const subjects = read('subjects'), sessions = read('sessions'), groups = read('groups')
    if (!subjects || !sessions || !groups || subjects.every((s) => s.level !== undefined)) return
    const next = splitByLevel({ subjects, sessions, groups })
    localStorage.setItem('optiplan:sessions', JSON.stringify(next.sessions))
    localStorage.setItem('optiplan:subjects', JSON.stringify(next.subjects))
  } catch { /* stockage indisponible ou illisible */ }
}
