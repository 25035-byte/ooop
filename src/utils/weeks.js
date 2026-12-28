// Une semaine est désignée par la date de son lundi : « 2026-12-28 ».
export const mondayOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const weekKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const dateOf = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d) }
export const shortDate = (d) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })

/** Semaines de l'année universitaire, de septembre à juillet. */
export function weeksOf(year) {
  const start = Number(year.slice(0, 4)), last = new Date(start + 1, 6, 31), out = []
  for (let d = mondayOf(new Date(start, 8, 1)); d <= last; d = addDays(d, 7)) out.push(weekKey(d))
  return out
}

/**
 * Une séance a lieu chaque semaine, sauf celles de `skip`.
 * Si `week` est renseigné, elle n'a lieu que cette semaine-là.
 */
export const occurs = (s, week) => (s.week ? s.week === week : !s.skip?.includes(week))

/** Première semaine de `weeks` où toutes ces séances ont lieu, sinon undefined. */
export const commonWeek = (list, weeks) => weeks.find((w) => list.every((s) => occurs(s, w)))
