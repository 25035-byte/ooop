import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useData } from '../../context/DataContext'
import { slotLabel, slotOf } from '../../utils/scheduling'
import { weekLabel } from '../common/time'

export function WeekNav({ week }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" className="btn-icon" aria-label="Semaine précédente" disabled={!week.canPrev} onClick={week.prev}><ChevronLeft size={18} /></button>
      <span className="min-w-0 flex-1 text-center text-sm font-semibold tabular-nums" aria-live="polite">{weekLabel(week.monday)}</span>
      <button type="button" className="btn-icon" aria-label="Semaine suivante" disabled={!week.canNext} onClick={week.next}><ChevronRight size={18} /></button>
    </div>
  )
}

/** Choix 1 (le professeur a enseigné) ou 0 (il n'a pas enseigné). */
export function RealisedToggle({ value, onChange, disabled, label }) {
  return (
    <div role="group" aria-label={`Réalisé : ${label}`} className="inline-flex shrink-0 overflow-hidden rounded-lg border border-slate-300">
      {[1, 0].map((v) => (
        <button key={v} type="button" disabled={disabled} aria-pressed={value === v} aria-label={v ? '1, séance réalisée' : '0, séance non réalisée'} onClick={() => onChange(v)}
          className={`h-9 w-10 font-bold transition-colors disabled:opacity-50 pointer-coarse:h-11 pointer-coarse:w-11 ${value === v ? (v ? 'bg-[#15803d] text-white' : 'bg-slate-200 text-ink') : 'bg-surface text-slate-500 hover:bg-slate-100'}`}>{v}</button>
      ))}
    </div>
  )
}

const Mark = ({ value, large }) => <span className={`grid shrink-0 place-items-center rounded-md font-bold ${large ? 'size-9' : 'size-6 text-sm'} ${value ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>{value}</span>

/** Suite des 1 et 0 de la semaine, une case par séance. */
export function RealisedMarks({ marks }) {
  if (!marks.length) return '—'
  const done = marks.filter(Boolean).length
  return (
    <span className="flex flex-wrap items-center gap-1" role="img" aria-label={`${done} séance${done > 1 ? 's' : ''} réalisée${done > 1 ? 's' : ''} sur ${marks.length}`}>
      {marks.map((m, i) => <Mark key={i} value={m} />)}
    </span>
  )
}

/** Séances d'une semaine : à noter pour leur professeur, en lecture seule pour les autres. */
export function SessionMarks({ sessions, week }) {
  const { G, R, isRealised, setSessionRealised, canMark } = useData()
  const list = [...sessions].sort((a, b) => a.day - b.day || slotOf(a.slot).start.localeCompare(slotOf(b.slot).start))
  return (
    <ul className="divide-y divide-line">
      {list.map((x) => {
        const value = isRealised(x.id, week.key), name = `${G[x.groupId]?.name ?? ''} ${slotLabel(x.day, x.slot)}`
        return (
          <li key={x.id} className="flex items-center gap-3">
            <Link to={`/emplois-du-temps?seance=${x.id}`} className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5 py-2.5 hover:text-secondary">
              <span className="font-medium">{slotLabel(x.day, x.slot)}</span><span className="text-sm text-muted">{x.type} · {G[x.groupId]?.name} · {R[x.roomId]?.name ?? 'Sans salle'}</span>
            </Link>
            {canMark(x) ? <RealisedToggle value={value} disabled={!week.started} label={name} onChange={(v) => setSessionRealised(x.id, week.key, v)} />
              : <span role="img" aria-label={`${name} : ${value ? '1, réalisée' : '0, non réalisée'}`}><Mark value={value} large /></span>}
          </li>
        )
      })}
    </ul>
  )
}
