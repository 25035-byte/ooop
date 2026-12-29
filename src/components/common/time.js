import { WEEK_NUMBERS } from '../../data/supnum'
import { addDays, mondayOf, shortDate, weekKey } from '../../utils/weeks'

export function timeAgo(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000))
  if (min < 1) return "à l'instant"
  if (min < 60) return `il y a ${min} min`
  if (min < 1440) return `il y a ${Math.floor(min / 60)} h`
  const d = Math.floor(min / 1440)
  return d < 7 ? `il y a ${d} j` : new Date(iso).toLocaleDateString('fr-FR')
}

/** « Semaine 12 · 21/12–27/12/2026 » avec le numéro de SupNum, sinon « Du 28/12 au 03/01/2027 ». */
export function weekLabel(date = new Date()) {
  const monday = mondayOf(date), sunday = addDays(monday, 6), n = WEEK_NUMBERS[weekKey(monday)]
  const end = `${shortDate(sunday)}/${sunday.getFullYear()}`
  return n ? `Semaine ${n} · ${shortDate(monday)}–${end}` : `Du ${shortDate(monday)} au ${end}`
}
