import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { dateOf } from '../../utils/weeks'
import { plural } from '../../utils/scheduling'
import { homeworkWeek } from '../homework/homework'
import { weekLabel } from './time'

const month = (key) => { const m = dateOf(key).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); return m[0].toUpperCase() + m.slice(1) }

/** Choix de la semaine : précédente, suivante, ou liste de toute l'année rangée par mois. */
export default function WeekNav() {
  const { week, homework } = useData()
  const due = (k) => homework.filter((h) => homeworkWeek(h) === k).length
  const months = [...new Set(week.weeks.map(month))]
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="flex min-w-0 items-center gap-1 max-sm:-mx-2 max-sm:w-[calc(100%+1rem)]">
        <button type="button" className="btn-icon shrink-0" aria-label="Semaine précédente" title="Semaine précédente" disabled={!week.canPrev} onClick={week.prev}><ChevronLeft size={18} /></button>
        <select aria-label="Semaine" value={week.key} onChange={(e) => week.go(e.target.value)} className="field min-w-0 flex-1 font-semibold sm:w-72 sm:flex-none">
          {months.map((m) => <optgroup key={m} label={m}>{week.weeks.filter((k) => month(k) === m).map((k) => <option key={k} value={k}>{weekLabel(dateOf(k)).replace('Semaine', 'Sem.').replace(/\/\d{4}$/, '')}{k === week.key ? '' : [k === week.today && ' (en cours)', (week.counts[k] > 0 || due(k) > 0) && ` – ${[week.counts[k] > 0 && plural(week.counts[k], 'séance'), due(k) > 0 && plural(due(k), 'devoir')].filter(Boolean).join(', ')}`].filter(Boolean).join('')}</option>)}</optgroup>)}
        </select>
        <button type="button" className="btn-icon shrink-0" aria-label="Semaine suivante" title="Semaine suivante" disabled={!week.canNext} onClick={week.next}><ChevronRight size={18} /></button>
      </div>
      {week.key !== week.current && <button type="button" className="btn px-3! text-secondary hover:bg-accent-100 max-sm:w-full" onClick={() => week.go(week.current)}>{week.current === week.today ? 'Revenir à cette semaine' : `Aller à : ${weekLabel(dateOf(week.current)).split(' · ')[0]}`}</button>}
    </div>
  )
}
