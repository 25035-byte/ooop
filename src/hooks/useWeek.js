import { useMemo } from 'react'
import { dateOf, mondayOf, weekKey, weeksOf } from '../utils/weeks'
import { useSessionState } from './useSessionState'

/**
 * Semaine choisie, commune à l'emploi du temps et aux matières. Par défaut : la semaine en cours,
 * ou la plus proche si l'année universitaire affichée est passée ou à venir.
 */
export function useWeek(year) {
  const [choice, setChoice] = useSessionState('semaine', null)
  const weeks = useMemo(() => weeksOf(year), [year])
  const today = weekKey(mondayOf(new Date()))
  const current = today < weeks[0] ? weeks[0] : today > weeks.at(-1) ? weeks.at(-1) : today
  const key = weeks.includes(choice) ? choice : current
  const i = weeks.indexOf(key)
  const go = (k) => setChoice(k === current ? null : k)
  return {
    key, weeks, current, today, monday: dateOf(key), go,
    markable: key <= today, // on ne note pas un cours futur
    canPrev: i > 0, canNext: i < weeks.length - 1, prev: () => go(weeks[i - 1]), next: () => go(weeks[i + 1]),
  }
}
