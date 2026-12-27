import { createContext, useCallback, useContext, useMemo } from 'react'
import * as mock from '../data/mockData'
import { clearStorage, useLocalStorage } from '../hooks/useLocalStorage'
import { useAuth } from './AuthContext'
import { byId, findConflicts, hoursOf, setSlots, slotKey, uid } from '../utils/scheduling'

const Ctx = createContext(null)
export const useData = () => useContext(Ctx)

const LABELS = { teachers: 'Enseignant', students: 'Étudiant', rooms: 'Salle', subjects: 'Matière', groups: 'Groupe', sessions: 'Séance', periods: 'Plage' }
const REF = { teachers: 'teacherId', rooms: 'roomId', subjects: 'subjectId', groups: 'groupId', periods: 'slot' }
const FEMININE = ['rooms', 'subjects', 'sessions', 'periods']

// Matières enregistrées avant l'ajout des groupes associés, puis du type (tronc commun ou spécialité)
const upgradeSubjects = (list) => list.map((s) => {
  const demo = mock.subjects.find((m) => m.id === s.id)
  return { ...s, groupIds: Array.isArray(s.groupIds) ? s.groupIds : demo?.groupIds ?? [], track: s.track ?? (demo?.code === s.code ? demo.track : 'commun') }
})

// Groupes enregistrés avant le passage au tronc commun : spécialité retirée, noms d'exemple mis à jour
const OLD_NAMES = { 'L2-DSI': 'L2-G1', 'L2-RSS': 'L2-G2', 'L2-CNM': 'L2-G3', 'L3-DSI': 'L3-G1', 'L3-RSS': 'L3-G2' }
const withoutTrack = (list) => list.map(({ specialty, ...g }) => { // eslint-disable-line no-unused-vars
  const next = OLD_NAMES[g.name]
  return next && !list.some((x) => x.name === next) ? { ...g, name: next } : g
})

export function DataProvider({ children }) {
  const { user } = useAuth()
  const canEdit = user.role !== 'enseignant'
  const [teachers, setTeachers] = useLocalStorage('teachers', mock.teachers)
  const [rooms, setRooms] = useLocalStorage('rooms', mock.rooms)
  const [subjects, setSubjects] = useLocalStorage('subjects', mock.subjects, upgradeSubjects)
  const [groups, setGroups] = useLocalStorage('groups', mock.groups, withoutTrack)
  const [students, setStudents] = useLocalStorage('students', mock.students)
  const [allSessions, setSessions] = useLocalStorage('sessions', mock.sessions)
  const [activities, setActivities] = useLocalStorage('activities', mock.buildActivities)
  const [year, setYear] = useLocalStorage('year', mock.CURRENT_YEAR)
  const [readIds, setReadIds] = useLocalStorage('read', [])
  const [periods, setPeriods] = useLocalStorage('periods', mock.periods)
  // Séances réalisées : { "idSéance@lundi": 1 }. Absent = 0.
  const [realised, setRealised] = useLocalStorage('realised', {})
  // Avant tout calcul ou affichage : horaires à jour pour les fonctions de planning
  useMemo(() => setSlots(periods), [periods])

  const setters = { teachers: setTeachers, rooms: setRooms, subjects: setSubjects, groups: setGroups, students: setStudents, periods: setPeriods, sessions: setSessions }

  const log = useCallback((type, text) => {
    setActivities((a) => [{ id: uid('a'), type, text, at: new Date().toISOString() }, ...a].slice(0, 40))
  }, [setActivities])

  const sessions = useMemo(() => allSessions.filter((s) => s.year === year), [allSessions, year])
  const maps = useMemo(() => ({ T: byId(teachers), R: byId(rooms), S: byId(subjects), G: byId(groups) }), [teachers, rooms, subjects, groups])
  const conflicts = useMemo(() => findConflicts(sessions, maps), [sessions, maps])

  const nameOf = (col, item) => (col === 'sessions' ? `${maps.S[item.subjectId]?.name ?? ''} – ${maps.G[item.groupId]?.name ?? ''}` : item.name)

  /** Le code sert d'identifiant : le renommer met à jour séances et indisponibilités. */
  const savePeriod = (item) => {
    const old = item.id, code = item.name.toUpperCase()
    const next = { id: code, name: code, start: item.start, end: item.end }
    setPeriods((l) => [...l.filter((p) => p.id !== old), next].sort((a, b) => a.start.localeCompare(b.start)))
    if (old && old !== code) {
      setSessions((l) => l.map((s) => (s.slot === old ? { ...s, slot: code } : s)))
      const rename = (l) => l.map((x) => ({ ...x, unavailable: x.unavailable.map((k) => { const [day] = k.split('-'); return k === slotKey(day, old) ? slotKey(day, code) : k }) }))
      setTeachers(rename); setRooms(rename)
    }
    log(old ? 'update' : 'create', `Plage ${old ? 'modifiée' : 'ajoutée'} : ${code} (${next.start}–${next.end})`)
    return next
  }

  /** Crée ou met à jour un élément. */
  const save = (col, item) => {
    // Un enseignant ne modifie que les disponibilités de sa propre fiche
    if (!canEdit) {
      if (col !== 'teachers' || item.id !== user.teacherId) return null
      setTeachers((l) => l.map((t) => (t.id === item.id ? { ...t, unavailable: item.unavailable } : t)))
      return item
    }
    if (col === 'periods') return savePeriod(item)
    const isNew = !item.id
    const next = isNew ? { ...item, id: uid(col[0]), ...(col === 'sessions' && { year }) } : item
    setters[col]((l) => (isNew ? [next, ...l] : l.map((x) => (x.id === next.id ? { ...x, ...next } : x))))
    // L'effectif d'un groupe n'est jamais inférieur à ses inscrits
    if (col === 'students' && next.groupId) {
      const enrolled = students.filter((s) => s.id !== next.id && s.groupId === next.groupId).length + 1
      setGroups((l) => l.map((g) => (g.id === next.groupId && g.students < enrolled ? { ...g, students: enrolled } : g)))
    }
    const e = FEMININE.includes(col) ? 'e' : ''
    log(isNew ? 'create' : 'update', `${LABELS[col]} ${isNew ? `ajouté${e}` : `modifié${e}`} : ${nameOf(col, next)}`)
    return next
  }

  /** Nombre de séances (toutes années) qui utilisent cet élément. */
  const usage = (col, id) => (REF[col] ? allSessions.filter((s) => s[REF[col]] === id).length : 0)

  /** Supprime un élément ainsi que les séances qui en dépendent. */
  const remove = (col, item) => {
    if (!canEdit) return
    setters[col]((l) => l.filter((x) => x.id !== item.id))
    if (REF[col]) setSessions((l) => l.filter((s) => s[REF[col]] !== item.id))
    if (col === 'teachers') setSubjects((l) => l.map((s) => (s.teacherId === item.id ? { ...s, teacherId: '' } : s)))
    if (col === 'periods') {
      const clean = (l) => l.map((x) => ({ ...x, unavailable: x.unavailable.filter((k) => k.slice(2) !== item.id) }))
      setTeachers(clean); setRooms(clean)
    }
    if (col === 'groups') {
      setSubjects((l) => l.map((s) => ({ ...s, groupIds: s.groupIds.filter((g) => g !== item.id) })))
      setStudents((l) => l.map((s) => (s.groupId === item.id ? { ...s, groupId: '' } : s)))
    }
    log('delete', `${LABELS[col]} supprimé${FEMININE.includes(col) ? 'e' : ''} : ${nameOf(col, item)}`)
  }

  const isRealised = (sessionId, week) => (realised[`${sessionId}@${week}`] ? 1 : 0)
  /** Seul le professeur de la séance peut noter 1 ou 0. */
  const canMark = (session) => user.role === 'enseignant' && !!user.teacherId && session?.teacherId === user.teacherId
  /** Heures réalisées depuis le début, toutes semaines notées. */
  const realisedHours = (list) => {
    const marks = Object.keys(realised).map((k) => k.split('@')[0])
    return list.reduce((n, s) => n + marks.filter((m) => m === s.id).length * hoursOf([s]), 0)
  }
  const setSessionRealised = (sessionId, week, value) => {
    if (!canMark(allSessions.find((s) => s.id === sessionId))) return
    setRealised((r) => { const next = { ...r }; if (value) next[`${sessionId}@${week}`] = 1; else delete next[`${sessionId}@${week}`]; return next })
  }

  const notifications = useMemo(() => {
    const out = []
    const mine = (c) => canEdit || c.ids.some((id) => sessions.find((s) => s.id === id)?.teacherId === user.teacherId)
    conflicts.list.filter(mine).forEach((c) => out.push({ id: `c:${c.type}:${c.ids.join('+')}:${c.day}${c.slot}`, kind: 'conflict', text: c.message, day: c.day, slot: c.slot, sessionId: c.ids[0] }))
    if (canEdit) activities.slice(0, 6).forEach((a) => out.push({ id: a.id, kind: a.type, text: a.text, at: a.at }))
    return out.map((n) => ({ ...n, read: readIds.includes(n.id) }))
  }, [conflicts, activities, readIds, sessions, canEdit, user.teacherId])

  const markRead = (ids) => setReadIds((r) => [...new Set([...r, ...ids])].slice(-300))

  const reset = () => {
    if (user.role !== 'admin') return
    clearStorage()
    setTeachers(mock.teachers); setRooms(mock.rooms); setSubjects(mock.subjects); setGroups(mock.groups); setStudents(mock.students)
    setSessions(mock.sessions); setActivities(mock.buildActivities())
    setYear(mock.CURRENT_YEAR); setReadIds([]); setPeriods(mock.periods); setRealised({})
  }

  return (
    <Ctx.Provider value={{
      teachers, rooms, subjects, groups, students, periods, sessions, ...maps, maps, conflicts, activities,
      canEdit, year, setYear, notifications, markRead, save, remove, usage, reset, isRealised, realisedHours, canMark, setSessionRealised,
    }}>
      {children}
    </Ctx.Provider>
  )
}
