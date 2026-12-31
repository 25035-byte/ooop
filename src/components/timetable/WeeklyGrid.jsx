import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useAgenda } from '../../hooks/useAgenda'
import { DAYS, SLOTS, slotKey } from '../../utils/scheduling'
import { addDays, shortDate } from '../../utils/weeks'
import ScheduleCell from './ScheduleCell'

const Time = ({ s }) => <><span className="block text-base font-bold tabular-nums">{s.start}</span><span className="block text-sm font-normal tabular-nums text-muted">{s.end}</span><span className="block text-xs font-semibold text-muted">{s.id}</span></>

/** Grille hebdomadaire : tableau si la place suffit, sinon vue par jour (téléphone, tablette). */
export default function WeeklyGrid({ cells, filter, jumpKey, ...handlers }) {
  const { week, yearSessions } = useData()
  const agenda = useAgenda(yearSessions)
  // Repères « en cours » et « prochaine » seulement dans la vraie semaine en cours
  const marks = week.key === agenda.week ? { live: agenda.liveIds, next: agenda.nextIds } : {}
  const days = DAYS.map((name, i) => ({ name, i, date: addDays(week.monday, i) }))
  const today = week.key === week.today ? (new Date().getDay() + 6) % 7 : -1
  const [day, setDay] = useState(() => {
    // Mobile : aujourd'hui s'il y a cours, sinon le premier jour occupé
    const has = (d) => SLOTS.some((s) => cells[slotKey(d, s.id)].visible.length)
    if (today >= 0 && today < days.length && has(today)) return today
    return days.find((d) => has(d.i))?.i ?? 0
  })
  // Téléphone : après un filtre ou une recherche, aller au premier jour qui a un résultat
  const has = (d) => SLOTS.some((s) => cells[slotKey(d, s.id)].visible.length)
  useEffect(() => { if (!has(day)) setDay(days.find((d) => has(d.i))?.i ?? day) }, [jumpKey]) // eslint-disable-line react-hooks/exhaustive-deps
  // Point sous le jour : séance (violet) ou conflit (orange)
  const dot = (d) => {
    const list = SLOTS.map((s) => cells[slotKey(d, s.id)])
    return list.some((c) => c.status === 'conflict') ? 'bg-warning' : list.some((c) => c.visible.length) ? 'bg-secondary' : 'bg-transparent'
  }
  // Glisser à gauche ou à droite pour changer de jour
  const touch = useRef(null)
  const start = (e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY] }
  const end = (e) => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current[0], dy = e.changedTouches[0].clientY - touch.current[1]
    touch.current = null
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) setDay((d) => Math.min(days.length - 1, Math.max(0, d + (dx < 0 ? 1 : -1))))
  }
  const dimmed = (c) => filter !== 'all' && c.status !== filter

  return (
    <div className="@container">
      <div className="print-grid panel hidden overflow-x-auto @min-[940px]:block print:block">
        <table className="w-full min-w-[900px] table-fixed border-separate border-spacing-0">
          <caption className="sr-only">Emploi du temps hebdomadaire</caption>
          <thead><tr>
            <th scope="col" className="sticky left-0 z-10 w-20 border-b border-r border-line bg-slate-50 px-3 py-2.5 text-left font-semibold">Créneau</th>
            {days.map((d) => <th key={d.i} scope="col" className={`border-b border-r border-line px-3 py-2.5 text-left font-semibold last:border-r-0 ${d.i === today ? 'bg-accent-100' : 'bg-slate-50'}`}>{d.name} <span className="font-normal tabular-nums text-muted">{shortDate(d.date)}</span>{d.i === today && <span className="block text-sm font-semibold text-secondary">Aujourd'hui</span>}</th>)}
          </tr></thead>
          <tbody>
            {SLOTS.map((s) => (
              <tr key={s.id} className="group/row">
                <th scope="row" className="sticky left-0 z-10 border-b border-r border-line bg-surface px-3 py-3 text-left align-top group-last/row:border-b-0"><Time s={s} /></th>
                {days.map((d) => { const c = cells[slotKey(d.i, s.id)]; return <td key={d.i} className="h-px border-b border-r border-line p-1.5 align-top last:border-r-0 group-last/row:border-b-0"><ScheduleCell cell={c} dimmed={dimmed(c)} {...marks} {...handlers} /></td> })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel @min-[940px]:hidden print:hidden" onTouchStart={start} onTouchEnd={end}>
        <div role="tablist" aria-label="Jour" className="sticky top-[calc(4rem+env(safe-area-inset-top))] sm:top-[84px] z-10 grid auto-cols-fr grid-flow-col rounded-t-xl border-b border-line bg-surface">
          {days.map((d) => (
            <button key={d.i} type="button" role="tab" aria-selected={day === d.i} onClick={() => setDay(d.i)} className={`flex h-16 flex-col items-center justify-center gap-0.5 border-b-2 text-base font-semibold transition-colors ${day === d.i ? 'border-secondary text-secondary' : 'border-transparent text-slate-600'}`} aria-current={d.i === today ? 'date' : undefined}><span className="leading-5 @min-[620px]:hidden">{d.name.slice(0, 3)}</span><span className="hidden leading-5 @min-[620px]:inline">{d.name}</span><span className={`grid h-6 min-w-6 place-items-center rounded-full px-1 text-sm font-semibold tabular-nums ${d.i === today ? 'bg-brand text-white' : ''}`}>{d.date.getDate()}</span><span className={`size-1.5 rounded-full ${dot(d.i)}`} /><span className="sr-only">{d.name}{d.i === today && ", aujourd'hui"}</span></button>
          ))}
        </div>
        <ul key={day} className="page-in divide-y divide-line">
          {SLOTS.map((s) => { const c = cells[slotKey(day, s.id)]; return <li key={s.id} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3 px-3 py-2.5"><div className="pt-0.5"><Time s={s} /></div><ScheduleCell cell={c} dimmed={dimmed(c)} {...marks} {...handlers} /></li> })}
        </ul>
        <div className="flex items-center justify-between border-t border-line p-1">
          <button type="button" className="btn text-slate-700 hover:bg-slate-100" disabled={day === 0} onClick={() => setDay(day - 1)}><ChevronLeft size={17} />{days[day - 1]?.name ?? 'Lundi'}</button>
          <button type="button" className="btn text-slate-700 hover:bg-slate-100" disabled={day === days.length - 1} onClick={() => setDay(day + 1)}>{days[day + 1]?.name ?? 'Samedi'}<ChevronRight size={17} /></button>
        </div>
      </div>
    </div>
  )
}
