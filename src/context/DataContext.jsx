import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as mock from '../data/mockData'
import { clearStorage, useLocalStorage } from '../hooks/useLocalStorage'
import { installMissing } from '../data/supnum'
import { useWeek } from '../hooks/useWeek'
import { useAuth } from './AuthContext'
import { byId, findConflicts, groupText, hoursOf, setSlots, slotKey, uid } from '../utils/scheduling'
import { attends, canAddHomework, canEditHomework, canSeeHomework, isStaff } from '../utils/access'
import { mode, refresh, serverData, startWith, useStore } from '../utils/remote'
import { upgradeStorage } from '../utils/upgrade'
import { commonWeek, mondayOf, occurs, weekKey } from '../utils/weeks'

const Ctx = createContext(null)
export const useData = () => useContext(Ctx)

const LABELS = { teachers: 'Enseignant', students: 'Étudiant', rooms: 'Salle', subjects: 'Matière', groups: 'Groupe', sessions: 'Séance', periods: 'Plage' }
const REF = { teachers: 'teacherId', rooms: 'roomId', subjects: 'subjectId', groups: 'groupIds', periods: 'slot' }
const uses = (s, field, id) => [s[field]].flat().includes(id)
const FEMININE = ['rooms', 'subjects', 'sessions', 'periods']

// Groupes enregistrés avant le passage au tronc commun : spécialité retirée, noms d'exemple mis à jour
const OLD_NAMES = { 'L2-DSI': 'L2-G1', 'L2-RSS': 'L2-G2', 'L2-CNM': 'L2-G3', 'L3-DSI': 'L3-G1', 'L3-RSS': 'L3-G2' }
const withoutTrack = (list) => list.map(({ specialty, ...g }) => { // eslint-disable-line no-unused-vars
  const next = OLD_NAMES[g.name]
  return next && !list.some((x) => x.name === next) ? { ...g, name: next } : g
})

/** Avant la première lecture : mise à niveau, puis installation des documents officiels manquants. */
function prepare(user) {
  if (!mode.remote) return upgradeStorage()
  if (!isStaff(user)) return
  const server = serverData()
  if (!server.fresh) {
    const { db, imports } = installMissing(server, server.imports)
    return startWith({ ...db, imports })
  }
  // Base neuve : elle reçoit les données de ce navigateur, sinon celles de SupNum
  upgradeStorage()
  const local = (k, initial) => { try { return JSON.parse(localStorage.getItem(`optiplan:${k}`)) ?? initial } catch { return initial } }
  startWith({
    ...Object.fromEntries(['teachers', 'rooms', 'subjects', 'groups', 'students', 'sessions', 'homework', 'periods'].map((k) => [k, local(k, mock[k])])),
    homework: local('homework', mock.homework).filter((h) => !h.personal).map((h) => ({ ...h, authorId: '' })), activities: local('activities', []), realised: local('realised', {}), imports: mock.IMPORTS,
    progress: Object.fromEntries(local('homework', []).filter((h) => h.status).map((h) => [`${h.id}@${user.id}`, h.status])),
  })
}

export function DataProvider({ children }) {
  const { user } = useAuth()
  const canEdit = isStaff(user)
  useState(() => prepare(user)) // une fois, avant la première lecture
  const [teachers, setTeachers] = useStore('teachers', mock.teachers)
  const [rooms, setRooms] = useStore('rooms', mock.rooms)
  const [subjects, setSubjects] = useStore('subjects', mock.subjects)
  const [groups, setGroups] = useStore('groups', mock.groups, withoutTrack)
  const [students, setStudents] = useStore('students', mock.students)
  const [allSessions, setSessions] = useStore('sessions', mock.sessions)
  const [activities, setActivities] = useStore('activities', mock.buildActivities)
  const [year, setYear] = useLocalStorage('year', mock.CURRENT_YEAR)
  const [readIds, setReadIds] = useLocalStorage('read', [])
  const [periods, setPeriods] = useStore('periods', mock.periods)
  // Devoirs : { id, subjectId, title, description, type, level, specialties, published, due: '2027-01-08', start, end, groupIds, personal, authorId }
  const [allHomework, setHomework] = useStore('homework', mock.homework)
  // Statut de chaque devoir, propre à chaque utilisateur : { "devoir@utilisateur": 'doing' }
  const [progress, setProgress] = useStore('progress', {})
  // Documents officiels installés (voir data/supnum et utils/upgrade)
  const [, setImports] = useStore('imports', mock.IMPORTS)
  // Séances réalisées : { "idSéance@lundi": 1 }. Absent = 0.
  const [realised, setRealised] = useStore('realised', {})
  // Avant tout calcul ou affichage : horaires à jour pour les fonctions de planning
  useMemo(() => setSlots(periods), [periods])

  const setters = { teachers: setTeachers, rooms: setRooms, subjects: setSubjects, groups: setGroups, students: setStudents, periods: setPeriods, sessions: setSessions }

  const log = useCallback((type, text) => {
    setActivities((a) => [{ id: uid('a'), type, text, at: new Date().toISOString() }, ...a].slice(0, 40))
  }, [setActivities])

  // yearSessions : toute l'année ; sessions : semaine en cours ; weekSessions : semaine choisie
  const yearSessions = useMemo(() => allSessions.filter((s) => s.year === year && (user.role !== 'etudiant' || attends(user, s, subjects.find((x) => x.id === s.subjectId)))), [allSessions, subjects, user, year])
  const week = useWeek(year, yearSessions)
  const sessions = useMemo(() => yearSessions.filter((s) => occurs(s, week.current)), [yearSessions, week.current])
  const weekSessions = useMemo(() => yearSessions.filter((s) => occurs(s, week.key)), [yearSessions, week.key])
  const maps = useMemo(() => ({ T: byId(teachers), R: byId(rooms), S: byId(subjects), G: byId(groups) }), [teachers, rooms, subjects, groups])
  // Pour ouvrir une séance ou un conflit : la semaine en cours d'abord, puis les suivantes, puis les passées
  const weekOrder = useMemo(() => [...week.weeks.filter((w) => w >= week.current), ...week.weeks.filter((w) => w < week.current)], [week.weeks, week.current])
  const conflicts = useMemo(() => findConflicts(yearSessions, maps, weekOrder), [yearSessions, maps, weekOrder])
  const weekConflicts = useMemo(() => findConflicts(weekSessions, maps), [weekSessions, maps])
  /** Semaine à afficher pour voir cette séance. */
  const weekFor = (s) => (occurs(s, week.key) ? week.key : commonWeek([s], weekOrder))

  const nameOf = (col, item) => (col === 'sessions' ? `${maps.S[item.subjectId]?.name ?? ''} – ${groupText(item, maps.G)}` : item.name)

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
    // Une matière n'est associée qu'aux groupes de son niveau
    if (col === 'subjects') item = { ...item, groupIds: item.groupIds.filter((id) => maps.G[id]?.level === item.level) }
    if (col === 'groups' && item.id) setSubjects((l) => l.map((s) => (s.level !== item.level && s.groupIds.includes(item.id) ? { ...s, groupIds: s.groupIds.filter((g) => g !== item.id) } : s)))
    const isNew = !item.id
    const next = isNew ? { ...item, id: uid(col[0]) } : item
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

  /** Déplace ou retire la note 1 d'une séance pour une semaine. */
  const moveMark = (from, to, key) => setRealised((r) => {
    if (!r[`${from}@${key}`]) return r
    const { [`${from}@${key}`]: mark, ...rest } = r
    return to ? { ...rest, [`${to}@${key}`]: mark } : rest
  })

  /**
   * Enregistre une séance pour la semaine choisie (scope « week ») ou pour toutes (« all »).
   * Modifier une seule semaine d'une séance habituelle : elle est retirée de cette semaine et remplacée
   * par une copie dont `origin` désigne la séance habituelle.
   */
  const saveSession = (item, scope) => {
    if (!canEdit) return null
    week.go(week.key) // la semaine affichée ne change pas, même si la semaine par défaut change
    const old = item.id && allSessions.find((s) => s.id === item.id)
    const key = old?.week || week.key
    const verb = old ? 'modifiée' : 'ajoutée'
    let next
    if (scope === 'week' && old && !old.week) {
      next = { ...item, id: uid('s'), week: key, skip: [], origin: old.id }
      setSessions((l) => [next, ...l.map((s) => (s.id === old.id ? { ...s, skip: [...(s.skip ?? []), key] } : s))])
      moveMark(old.id, next.teacherId === old.teacherId ? next.id : null, key)
    } else if (scope === 'all' && old?.week && allSessions.some((s) => s.id === old.origin)) {
      // La version d'une semaine devient la séance habituelle
      const base = allSessions.find((s) => s.id === old.origin)
      next = { ...item, id: base.id, week: '', skip: (base.skip ?? []).filter((w) => w !== key), origin: '' }
      setSessions((l) => l.filter((s) => s.id !== old.id).map((s) => (s.id === base.id ? next : s)))
      moveMark(old.id, next.teacherId === old.teacherId ? base.id : null, key)
    } else {
      next = { ...item, id: item.id ?? uid('s'), year: old?.year ?? year, week: scope === 'week' ? key : '', skip: scope === 'week' ? [] : old?.skip ?? [], origin: scope === 'week' ? old?.origin ?? '' : '' }
      setSessions((l) => (old ? l.map((s) => (s.id === next.id ? next : s)) : [next, ...l]))
    }
    log(old ? 'update' : 'create', `Séance ${verb}${scope === 'week' ? ' pour une semaine' : ''} : ${nameOf('sessions', next)}`)
    return next
  }

  /** Supprime une séance pour la semaine choisie, ou partout avec ses versions d'une semaine. */
  const removeSession = (item, scope) => {
    if (!canEdit) return
    week.go(week.key)
    if (scope === 'week' && !item.week) {
      setSessions((l) => l.map((s) => (s.id === item.id ? { ...s, skip: [...(s.skip ?? []), week.key] } : s)))
      moveMark(item.id, null, week.key)
    } else setSessions((l) => l.filter((s) => s.id !== item.id && s.origin !== item.id))
    log('delete', `Séance supprimée${scope === 'week' ? ' pour une semaine' : ''} : ${nameOf('sessions', item)}`)
  }

  /** Niveaux des séances déjà planifiées pour une matière (ou, pour un groupe, niveaux de leurs matières). */
  const plannedLevels = (col, id) => [...new Set(allSessions.filter((s) => uses(s, REF[col], id)).flatMap((s) => (col === 'groups' ? [maps.S[s.subjectId]] : s.groupIds.map((g) => maps.G[g]))).map((x) => x?.level).filter(Boolean))].sort()

  /** Nombre de séances (toutes années) qui utilisent cet élément. */
  const usage = (col, id) => (REF[col] ? allSessions.filter((s) => uses(s, REF[col], id)).length : 0)

  /** Supprime un élément ainsi que les séances qui en dépendent. */
  const remove = (col, item) => {
    if (!canEdit) return
    setters[col]((l) => l.filter((x) => x.id !== item.id))
    if (col === 'groups') setSessions((l) => l.map((s) => ({ ...s, groupIds: s.groupIds.filter((g) => g !== item.id) })).filter((s) => s.groupIds.length))
    else if (REF[col]) setSessions((l) => l.filter((s) => s[REF[col]] !== item.id))
    if (col === 'subjects') setHomework((l) => l.filter((h) => h.subjectId !== item.id))
    if (col === 'groups') setHomework((l) => l.map((h) => ({ ...h, groupIds: h.groupIds.filter((g) => g !== item.id) })))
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

  /** Enseignants d'une matière : le responsable puis ceux de ses séances de l'année. */
  const teachersOf = (subjectId) => [...new Set([maps.S[subjectId]?.teacherId, ...yearSessions.filter((s) => s.subjectId === subjectId).map((s) => s.teacherId)])].filter((id) => maps.T[id])

  // Devoirs de l'année affichée (septembre à août) que l'utilisateur peut voir, avec son propre statut
  const canHomework = (subjectId) => canAddHomework(user, maps.S[subjectId], allSessions)
  const editsHomework = (h) => canEditHomework(user, h, maps.S[h.subjectId], allSessions)
  const homework = allHomework.filter((h) => { const y = Number(h.due.slice(0, 4)) - (h.due.slice(5, 7) < '09' ? 1 : 0); return `${y}-${y + 1}` === year && maps.S[h.subjectId] && canSeeHomework(user, h, maps.S[h.subjectId], allSessions) })
    .map((h) => ({ ...h, status: progress[`${h.id}@${user.id}`] ?? (canEdit && h.status) ?? 'todo' })).map((h) => (h.status ? h : { ...h, status: 'todo' }))
    .sort((a, b) => a.due.localeCompare(b.due) || a.start.localeCompare(b.start) || a.title.localeCompare(b.title, 'fr'))
  const setHomeworkStatus = (id, status) => setProgress((p) => ({ ...p, [`${id}@${user.id}`]: status }))
  const saveHomework = ({ status, ...item }) => {
    const old = item.id && allHomework.find((h) => h.id === item.id), subject = maps.S[item.subjectId]
    if (!canHomework(item.subjectId) || (old && !editsHomework(old))) return null
    const student = user.role === 'etudiant'
    // Le niveau est celui de la matière ; les spécialités et les groupes aussi en font partie
    const next = {
      ...item, id: item.id ?? uid('d'), level: subject.level, specialties: student ? [user.specialty] : item.specialties.filter((s) => subject.specialties.includes(s)),
      groupIds: student ? [] : item.groupIds.filter((g) => subject.groupIds.includes(g)), personal: old ? old.personal : student, authorId: old ? old.authorId : user.id,
    }
    setHomework((l) => (old ? l.map((h) => (h.id === item.id ? next : h)) : [next, ...l]))
    if (status) setHomeworkStatus(next.id, status)
    if (!next.personal) log(old ? 'update' : 'create', `Devoir ${old ? 'modifié' : 'ajouté'} : ${next.title} (${subject.name})`)
    return next
  }
  const removeHomework = (item) => {
    if (!editsHomework(item)) return
    setHomework((l) => l.filter((h) => h.id !== item.id))
    setProgress((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith(`${item.id}@`))))
    if (!item.personal) log('delete', `Devoir supprimé : ${item.title}`)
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
    if (week > weekKey(mondayOf(new Date())) || !canMark(allSessions.find((s) => s.id === sessionId))) return
    setRealised((r) => { const next = { ...r }; if (value) next[`${sessionId}@${week}`] = 1; else delete next[`${sessionId}@${week}`]; return next })
  }

  const notifications = useMemo(() => {
    const out = []
    const mine = (c) => canEdit || !!user.teacherId && c.ids.some((id) => yearSessions.find((s) => s.id === id)?.teacherId === user.teacherId)
    conflicts.list.filter(mine).forEach((c) => out.push({ id: `c:${c.type}:${c.ids.join('+')}:${c.day}${c.slot}`, kind: 'conflict', text: c.message, day: c.day, slot: c.slot, sessionId: c.ids[0], week: c.week }))
    if (canEdit) activities.slice(0, 6).forEach((a) => out.push({ id: a.id, kind: a.type, text: a.text, at: a.at }))
    return out.map((n) => ({ ...n, read: readIds.includes(n.id) }))
  }, [conflicts, activities, readIds, yearSessions, canEdit, user.teacherId])

  const markRead = (ids) => setReadIds((r) => [...new Set([...r, ...ids])].slice(-300))

  const reset = () => {
    if (user.role !== 'admin') return
    clearStorage()
    setTeachers(mock.teachers); setRooms(mock.rooms); setSubjects(mock.subjects); setGroups(mock.groups); setStudents(mock.students)
    setSessions(mock.sessions); setActivities(mock.buildActivities())
    setYear(mock.CURRENT_YEAR); setReadIds([]); setPeriods(mock.periods); setRealised({}); setHomework(mock.homework); setProgress({}); setImports(mock.IMPORTS); week.go(null)
  }

  // Plusieurs personnes travaillent sur la même base : reprise des données en revenant sur la page
  useEffect(() => {
    if (!mode.remote) return
    const pull = () => { if (document.visibilityState === 'visible' && !document.querySelector('dialog[open]')) refresh().catch(() => {}) }
    document.addEventListener('visibilitychange', pull)
    const timer = setInterval(pull, 60000)
    return () => { document.removeEventListener('visibilitychange', pull); clearInterval(timer) }
  }, [])

  return (
    <Ctx.Provider value={{
      teachers, rooms, subjects, groups, students, periods, sessions, yearSessions, weekSessions, week, weekOrder, weekFor, ...maps, maps, conflicts, weekConflicts, activities,
      canEdit, year, setYear, notifications, markRead, save, remove, saveSession, removeSession, plannedLevels, usage, teachersOf, homework, canHomework, editsHomework, setHomeworkStatus, saveHomework, removeHomework, reset, isRealised, realisedHours, canMark, setSessionRealised,
    }}>
      {children}
    </Ctx.Provider>
  )
}
