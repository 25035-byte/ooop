import { useMemo } from 'react'
import { dateOf, mondayOf, occurs, weekKey, weeksOf } from '../utils/weeks'
import { useSessionState } from './useSessionState'

/**
 * Semaine choisie, commune à l'emploi du temps, aux matières et aux devoirs.
 * Par défaut (current) : la semaine en cours si elle a des séances, sinon la dernière semaine planifiée,
 * sinon la prochaine. today reste toujours la vraie semaine en cours.
 */
export function useWeek(year, sessions) {
  const [choice, setChoice] = useSessionState('semaine', null)
  const weeks = useMemo(() => weeksOf(year), [year])
  const today = weekKey(mondayOf(new Date()))
  const base = today < weeks[0] ? weeks[0] : today > weeks.at(-1) ? weeks.at(-1) : today
  const counts = useMemo(() => Object.fromEntries(weeks.map((w) => [w, sessions.filter((s) => occurs(s, w)).length])), [weeks, sessions])
  const planned = weeks.filter((w) => counts[w])
  const current = planned.filter((w) => w <= base).at(-1) ?? planned[0] ?? base
  const key = weeks.includes(choice) ? choice : current
  const i = weeks.indexOf(key)
  const go = (k) => setChoice(k === current ? null : k)
  return {
    key, weeks, counts, current, today, monday: dateOf(key), go,
    markable: key <= today, // on ne note pas un cours futur
    canPrev: i > 0, canNext: i < weeks.length - 1, prev: () => go(weeks[i - 1]), next: () => go(weeks[i + 1]),
  }
}
