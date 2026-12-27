import { useState } from 'react'
import { useData } from '../context/DataContext'

const mondayOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
const shift = (d, weeks) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * weeks)
const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/**
 * Semaine affichée pour noter les séances réalisées, limitée à l'année universitaire (septembre–juillet)
 * et jamais au-delà de la semaine en cours : on ne note pas un cours futur.
 */
export function useWeek() {
  const { year } = useData()
  const [offset, setOffset] = useState({ year, n: 0 })
  const start = Number(year.slice(0, 4))
  const first = mondayOf(new Date(start, 8, 1))
  const last = new Date(Math.min(mondayOf(new Date()), mondayOf(new Date(start + 1, 6, 31))))
  const started = last >= first
  const n = offset.year === year ? offset.n : 0
  const monday = started ? shift(last, n) : first
  const move = (by) => setOffset({ year, n: n + by })
  return { monday, key: keyOf(monday), started, canPrev: started && shift(monday, -1) >= first, canNext: started && n < 0, prev: () => move(-1), next: () => move(1) }
}
