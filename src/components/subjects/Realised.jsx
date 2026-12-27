import { ChevronLeft, ChevronRight } from 'lucide-react'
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

/** Suite des 1 et 0 de la semaine, une case par séance. */
export function RealisedMarks({ marks }) {
  if (!marks.length) return '—'
  const done = marks.filter(Boolean).length
  return (
    <span className="flex flex-wrap items-center gap-1" role="img" aria-label={`${done} séance${done > 1 ? 's' : ''} réalisée${done > 1 ? 's' : ''} sur ${marks.length}`}>
      {marks.map((m, i) => <span key={i} className={`grid size-6 place-items-center rounded-md text-sm font-bold ${m ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>{m}</span>)}
    </span>
  )
}
