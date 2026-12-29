import { mondayOf, dateOf, weekKey } from '../../utils/weeks'

export const HOMEWORK_STATUS = [{ value: 'todo', label: 'À faire' }, { value: 'doing', label: 'En cours' }, { value: 'done', label: 'Terminé' }]
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }
/** Date du jour au format des champs de date : « 2026-12-29 ». */
export const todayKey = () => weekKey(today())
export const isLate = (h) => h.status !== 'done' && h.due < todayKey()
export const isUpcoming = (h) => h.status !== 'done' && h.due >= todayKey()
/** Semaine (lundi) de la date de remise. */
export const homeworkWeek = (h) => weekKey(mondayOf(dateOf(h.due)))

export function dueText(h) {
  const n = Math.round((dateOf(h.due) - today()) / 86400000)
  if (n === 0) return "Aujourd'hui"
  if (n === 1) return 'Demain'
  if (n > 1) return `Dans ${n} jours`
  return n === -1 ? 'Hier' : `Il y a ${-n} jours`
}
export const dueDate = (h) => { const t = dateOf(h.due).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1) }
