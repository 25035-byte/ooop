export function timeAgo(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000))
  if (min < 1) return "à l'instant"
  if (min < 60) return `il y a ${min} min`
  if (min < 1440) return `il y a ${Math.floor(min / 60)} h`
  const d = Math.floor(min / 1440)
  return d < 7 ? `il y a ${d} j` : new Date(iso).toLocaleDateString('fr-FR')
}

/** « Semaine 52 · 21/12–26/12/2026 » : semaine ISO en cours, du lundi au samedi. */
export function weekLabel(now = new Date()) {
  const at = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + n)
  const monday = at(0), saturday = at(5), thursday = at(3)
  const firstThursday = new Date(thursday.getFullYear(), 0, 4)
  firstThursday.setDate(4 - ((firstThursday.getDay() + 6) % 7) + 3)
  const week = 1 + Math.round((thursday - firstThursday) / 604800000)
  const dm = (d) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
  return `Semaine ${week} · ${dm(monday)}–${dm(saturday)}/${saturday.getFullYear()}`
}
