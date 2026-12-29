import { SESSION_TYPES } from '../data/mockData'
import { commonWeek, dateOf, shortDate } from './weeks'

export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
// Plages horaires de l'année, modifiables dans la page « Plages horaires ».
// Liste unique partagée : DataContext la met à jour avec setSlots().
export const SLOTS = []
const toMin = (t) => { const [h, m] = t.split(':'); return +h * 60 + +m }
export function setSlots(periods) {
  SLOTS.splice(0, SLOTS.length, ...periods.map((p) => ({ ...p, hours: (toMin(p.end) - toMin(p.start)) / 60 })))
}

export const slotKey = (day, slot) => `${day}-${slot}`
export const slotOf = (id) => SLOTS.find((s) => s.id === id) ?? { id, start: '', end: '', hours: 0 }
export const slotLabel = (day, slot) => `${DAYS[day]} · ${slot} (${slotOf(slot).start}–${slotOf(slot).end})`
export const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]))
export const fmt = (n, d = 1) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d })
export const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`
export const normalize = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Durée exacte : 2,667 → « 2 h 40 ». */
export const fmtH = (n) => { const m = Math.round(n * 60); return `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}` }
/** Tous les mots cherchés doivent être présents, dans n'importe quel ordre et sans tenir compte des accents. */
export const matches = (text, q) => { const t = normalize(text); return normalize(q).split(/\s+/).every((w) => t.includes(w)) }
/** « G1, G2, G3 » */
export const groupText = (s, G) => (s.groupIds ?? []).map((id) => G[id]?.name).filter(Boolean).join(', ')
export const isOnline = (room) => room?.type === 'En ligne'
export const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const CONFLICT_TYPES = {
  teacher: 'Enseignant', group: 'Groupe', room: 'Salle', capacity: 'Capacité', unavailable: 'Indisponibilité',
}

/** Conflits provoqués par une ressource seule (capacité, indisponibilités). */
export function ownConflicts(s, { T, R, G }) {
  const out = []
  const key = slotKey(s.day, s.slot)
  const room = R[s.roomId], teacher = T[s.teacherId]
  // Capacité ou effectif non renseigné : pas de contrôle
  const size = s.groupIds.reduce((n, id) => n + (Number(G[id]?.students) || 0), 0)
  if (room?.capacity && size > room.capacity)
    out.push({ type: 'capacity', message: `${room.name} (${room.capacity} places) est trop petite pour ${groupText(s, G)} (${size} étudiants)` })
  if (teacher?.unavailable?.includes(key)) out.push({ type: 'unavailable', message: `${teacher.name} est indisponible sur ce créneau` })
  if (room?.status === 'Maintenance') out.push({ type: 'unavailable', message: `${room.name} est en maintenance` })
  else if (room?.unavailable?.includes(key)) out.push({ type: 'unavailable', message: `${room.name} est bloquée sur ce créneau` })
  return out
}

const PAIRS = [['teacher', 'teacherId', 'T', 'enseigne déjà'], ['group', 'groupIds', 'G', 'a déjà cours'], ['room', 'roomId', 'R', 'est déjà occupée']]

/**
 * Renvoie la liste des conflits et un index { idSéance: [conflits] }.
 * weeks : semaines à contrôler quand les séances n'ont pas toutes lieu la même semaine ;
 * deux séances qui ne tombent jamais la même semaine ne sont pas en conflit.
 */
export function findConflicts(sessions, ctx, weeks) {
  const list = []
  const bySession = {}
  const add = (c, involved) => {
    if (weeks) {
      c.week = commonWeek(involved, weeks)
      if (!c.week) return
      if (involved.some((s) => s.week)) c.message += ` – semaine du ${shortDate(dateOf(c.week))}`
    }
    list.push(c); c.ids.forEach((id) => (bySession[id] ??= []).push(c))
  }
  const cells = {}
  for (const s of sessions) {
    (cells[slotKey(s.day, s.slot)] ??= []).push(s)
    ownConflicts(s, ctx).forEach((c) => add({ ...c, day: s.day, slot: s.slot, ids: [s.id] }, [s]))
  }
  for (const cell of Object.values(cells)) {
    for (let i = 0; i < cell.length; i++) for (let j = i + 1; j < cell.length; j++) {
      for (const [type, field, map, verb] of PAIRS) {
        const mine = [cell[i][field]].flat(), shared = [cell[j][field]].flat().filter((id) => id && mine.includes(id))
        if (shared.length && !(type === 'room' && isOnline(ctx.R[shared[0]]))) {
          const names = [cell[i], cell[j]].map((s) => type === 'group' ? ctx.S[s.subjectId]?.name : groupText(s, ctx.G))
          add({ type, day: cell[i].day, slot: cell[i].slot, ids: [cell[i].id, cell[j].id], message: `${shared.map((id) => ctx[map][id]?.name).join(', ')} ${verb} sur ce créneau (${names.join(' / ')})` }, [cell[i], cell[j]])
        }
      }
    }
  }
  return { list, bySession }
}

/** Conflits qu'une séance (brouillon) créerait face aux autres. */
export function checkSession(draft, sessions, ctx, weeks) {
  const d = { ...draft, id: draft.id ?? '__draft' }
  const others = sessions.filter((s) => s.id !== d.id && s.day === d.day && s.slot === d.slot)
  return findConflicts([d, ...others], ctx, weeks).bySession[d.id] ?? []
}

export const hoursOf = (sessions) => sessions.reduce((h, s) => h + slotOf(s.slot).hours, 0)

export const roomOccupancy = (sessions, rooms) => rooms.filter((r) => !isOnline(r)).map((r) => ({
  id: r.id, name: r.name,
  value: Math.round((new Set(sessions.filter((s) => s.roomId === r.id).map((s) => slotKey(s.day, s.slot))).size / (DAYS.length * SLOTS.length)) * 100),
}))

export const teacherLoad = (sessions, teachers) => teachers.map((t) => ({
  id: t.id, name: t.name, max: Number(t.maxHours) || null, value: Math.round(hoursOf(sessions.filter((s) => s.teacherId === t.id)) * 10) / 10,
}))

/** Créneau en cours, sinon le prochain de la semaine (lundi matin après le samedi). */
export function nextSlot(now = new Date()) {
  const day = (now.getDay() + 6) % 7
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const today = day < DAYS.length && SLOTS.find((s) => s.end > time)
  return today ? { day, slot: today.id } : { day: day + 1 < DAYS.length ? day + 1 : 0, slot: SLOTS[0].id }
}

/**
 * Heures hebdomadaires d'une matière. « Heures par semaine » s'entend pour chaque groupe :
 * prévu = heures × groupes, ou null si les heures ne sont pas renseignées ; planifié = durée réelle des séances. Un groupe non associé mais planifié compte aussi.
 */
export function subjectHours(subject, sessions) {
  const own = sessions.filter((s) => s.subjectId === subject.id)
  const ids = [...new Set([...subject.groupIds, ...own.flatMap((s) => s.groupIds)])]
  const groups = ids.map((id) => ({ id, planned: hoursOf(own.filter((s) => s.groupIds.includes(id))), expected: !subject.weeklyHours ? null : subject.groupIds.includes(id) ? Number(subject.weeklyHours) : 0 }))
  own.sort((a, b) => a.day - b.day || slotOf(a.slot).start.localeCompare(slotOf(b.slot).start))
  return {
    sessions: own, groups, planned: hoursOf(own), expected: subject.weeklyHours ? subject.groupIds.length * Number(subject.weeklyHours) : null,
    byType: Object.fromEntries(SESSION_TYPES.map((t) => [t, hoursOf(own.filter((s) => s.type === t))])),
  }
}
