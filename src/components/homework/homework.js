import { mondayOf, dateOf, weekKey } from '../../utils/weeks'

/** Devoir surveillé : épreuve à une heure précise. Les autres types sont des travaux à remettre. */
export const EXAM = 'Devoir surveillé'
export const HOMEWORK_TYPES = ['TP', 'TD', 'Exercice', 'Projet', 'Recherche', EXAM]
/** Statuts que chacun choisit pour soi. « En retard » est calculé à partir de la date limite. */
export const HOMEWORK_STATUS = [{ value: 'todo', label: 'À faire' }, { value: 'doing', label: 'En cours' }, { value: 'done', label: 'Terminé' }]
export const STATES = {
  todo: { label: 'À faire', tone: 'gray', dot: 'bg-slate-400' }, doing: { label: 'En cours', tone: 'blue', dot: 'bg-secondary' }, done: { label: 'Terminé', tone: 'green', dot: 'bg-success' },
  late: { label: 'En retard', tone: 'red', dot: 'bg-danger' }, planned: { label: 'Prévu', tone: 'orange', dot: 'bg-warning' }, past: { label: 'Passé', tone: 'gray', dot: 'bg-slate-300' },
}

const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }
/** Date du jour au format des champs de date : « 2026-12-29 ». */
export const todayKey = () => weekKey(today())
const clock = () => new Date().toTimeString().slice(0, 5)
export const isExam = (h) => h.type === EXAM

export function stateOf(h) {
  const now = todayKey()
  if (isExam(h)) return h.due < now || (h.due === now && h.end && h.end <= clock()) ? 'past' : 'planned'
  return h.status === 'done' ? 'done' : h.due < now ? 'late' : h.status
}
export const isLate = (h) => stateOf(h) === 'late'
export const isUpcoming = (h) => ['todo', 'doing', 'planned'].includes(stateOf(h))
const daysLeft = (h) => Math.round((dateOf(h.due) - today()) / 86400000)
/** Date limite dans les trois jours. */
export const isNear = (h) => isUpcoming(h) && daysLeft(h) <= 3
/** Semaine (lundi) de la date de remise. */
export const homeworkWeek = (h) => weekKey(mondayOf(dateOf(h.due)))
export const hours = (h) => (h.start ? `${h.start}–${h.end}` : '')

export function dueText(h) {
  const n = daysLeft(h)
  if (n === 0) return "Aujourd'hui"
  if (n === 1) return 'Demain'
  if (n > 1) return `Dans ${n} jours`
  return n === -1 ? 'Hier' : `Il y a ${-n} jours`
}
export const longDate = (key) => { const t = dateOf(key).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1) }
export const dueDate = (h) => longDate(h.due)
