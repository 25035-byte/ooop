import { useEffect, useMemo, useState } from 'react'
import { slotOf } from '../utils/scheduling'
import { mondayOf, occurs, weekKey } from '../utils/weeks'

const minutes = (t) => { const [h, m] = t.split(':'); return +h * 60 + +m }
const clock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
export const byTime = (a, b) => a.day - b.day || slotOf(a.slot).start.localeCompare(slotOf(b.slot).start)

/** Heure actuelle, relue chaque minute et au retour sur la page. */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => document.visibilityState === 'visible' && setNow(new Date())
    const timer = setInterval(tick, 60000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [])
  return now
}

/** Séances de la vraie semaine en cours, situées par rapport à maintenant. */
export function useAgenda(yearSessions) {
  const now = useNow()
  return useMemo(() => {
    const today = (now.getDay() + 6) % 7, time = clock(now), week = weekKey(mondayOf(now))
    const list = yearSessions.filter((s) => occurs(s, week)).sort(byTime)
    const over = (s) => s.day < today || (s.day === today && slotOf(s.slot).end <= time)
    const live = list.filter((s) => s.day === today && slotOf(s.slot).start <= time && slotOf(s.slot).end > time)
    const next = list.find((s) => !over(s) && !live.includes(s)) ?? null
    const wait = next?.day === today ? minutes(slotOf(next.slot).start) - minutes(time) : null
    return { now, week, today, list, live, next, wait, over, liveIds: new Set(live.map((s) => s.id)), nextIds: new Set(next ? list.filter((s) => s.day === next.day && s.slot === next.slot).map((s) => s.id) : []) }
  }, [now, yearSessions])
}

/** « dans 25 min », « dans 1 h 10 » */
export const waitText = (min) => (min < 60 ? `dans ${min} min` : `dans ${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`)
