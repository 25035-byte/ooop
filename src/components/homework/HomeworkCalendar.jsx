import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { addDays, dateOf, mondayOf, weekKey } from '../../utils/weeks'
import { plural } from '../../utils/scheduling'
import { STATES, longDate, stateOf, todayKey } from './homework'

const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
const shift = (month, n) => { const d = dateOf(`${month}-01`); return weekKey(new Date(d.getFullYear(), d.getMonth() + n, 1)).slice(0, 7) }

/** Mois de remise des devoirs. Toucher un jour affiche ses devoirs sous le calendrier. */
export default function HomeworkCalendar({ list, month, day, onMonth, onDay }) {
  const { S, year } = useData()
  const first = dateOf(`${month}-01`), start = mondayOf(first), now = todayKey()
  const title = first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  const days = Array.from({ length: 42 }, (_, i) => weekKey(addDays(start, i))).filter((_, i, a) => i < 28 || a[i - (i % 7)].startsWith(month))
  const used = [...new Set(list.filter((h) => h.due.startsWith(month)).map(stateOf))]
  const min = `${year.slice(0, 4)}-09`, max = `${year.slice(5)}-08`
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 px-2 py-2 sm:px-4">
        <button type="button" className="btn-icon" aria-label="Mois précédent" disabled={month <= min} onClick={() => onMonth(shift(month, -1))}><ChevronLeft size={18} /></button>
        <h2 aria-live="polite" className="min-w-40 text-center text-[17px] font-semibold first-letter:uppercase">{title}</h2>
        <button type="button" className="btn-icon" aria-label="Mois suivant" disabled={month >= max} onClick={() => onMonth(shift(month, 1))}><ChevronRight size={18} /></button>
        <ul className="ml-auto flex flex-wrap gap-x-4 gap-y-1 px-2 text-sm text-slate-600">{Object.keys(STATES).filter((k) => used.includes(k)).map((k) => <li key={k} className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${STATES[k].dot}`} />{STATES[k].label}</li>)}</ul>
      </div>
      <div aria-hidden="true" className="grid grid-cols-7 border-y border-line bg-slate-50 text-center text-sm font-semibold text-slate-600">{WEEKDAYS.map((d) => <span key={d} className="py-1.5"><span className="sm:hidden">{d[0]}</span><span className="max-sm:hidden">{d.slice(0, 3)}.</span></span>)}</div>
      <div className="grid grid-cols-7 gap-px border-b border-line bg-line">
        {days.map((key) => {
          const here = list.filter((h) => h.due === key), out = !key.startsWith(month), on = key === day
          return (
            <button key={key} type="button" aria-pressed={on} aria-label={`${longDate(key)}, ${here.length ? plural(here.length, 'devoir') : 'aucun devoir'}`} onClick={() => onDay(key)}
              className={`flex min-h-14 min-w-0 flex-col items-stretch gap-1 p-1 text-left sm:min-h-28 sm:p-1.5 ${on ? 'relative bg-accent-50 outline-2 -outline-offset-2 outline-secondary' : out ? 'bg-slate-50' : 'bg-surface hover:bg-slate-50'}`}>
              <span className={`grid size-7 place-items-center rounded-full text-sm font-semibold tabular-nums max-sm:mx-auto ${key === now ? 'bg-brand text-white' : out ? 'text-slate-500' : ''}`}>{Number(key.slice(8))}</span>
              {here.length > 0 && <span className="flex flex-wrap justify-center gap-0.5 sm:hidden">{here.slice(0, 4).map((h) => <span key={h.id} className={`size-1.5 rounded-full ${STATES[stateOf(h)].dot}`} />)}</span>}
              {here.slice(0, here.length > 3 ? 2 : 3).map((h) => <span key={h.id} className="hidden min-w-0 items-center gap-1.5 text-[13px] leading-5 sm:flex"><span className={`size-2 shrink-0 rounded-full ${STATES[stateOf(h)].dot}`} /><span className="truncate"><span className="font-semibold">{S[h.subjectId].code}</span> {h.title}</span></span>)}
              {here.length > 3 && <span className="hidden text-[13px] font-medium text-secondary sm:block">+ {here.length - 2} autres</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
