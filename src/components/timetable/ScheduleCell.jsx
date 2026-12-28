import { AlertTriangle, Ban, CalendarClock, DoorOpen, GraduationCap, Plus, Users } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { slotLabel } from '../../utils/scheduling'

function SessionCard({ session: s, conflict, onClick, dense }) {
  const { S, T, G, R } = useData()
  const Row = ({ icon: Icon, children }) => <span className="flex min-w-0 items-start gap-1.5 text-sm text-slate-700"><Icon size={14} className="mt-[3px] shrink-0 text-slate-500" /><span className="min-w-0 wrap-break-word">{children}</span></span>
  return (
    <button type="button" onClick={onClick} aria-label={`${S[s.subjectId]?.name}, ${G[s.groupId]?.name}, ${slotLabel(s.day, s.slot)}, ${conflict ? 'conflit' : 'occupé'}${s.week ? ', cette semaine seulement' : ''}`}
      className={`flex w-full min-w-0 flex-1 flex-col rounded-lg border p-2.5 text-left transition active:scale-[0.99] ${conflict ? 'border-amber-400 bg-amber-50 hover:bg-amber-100' : 'border-red-200 bg-red-50 hover:bg-red-100'}`}>
      <span className="flex w-full items-start gap-1.5">
        <span className="min-w-0 flex-1 text-base font-semibold leading-snug wrap-break-word">{S[s.subjectId]?.name ?? 'Matière supprimée'}</span>
        {conflict ? <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-700" /> : <span className="mt-1.5 size-2 shrink-0 rounded-full bg-danger" />}
      </span>
      {dense
        ? <span className="mt-0.5 block w-full text-sm leading-[1.45] text-slate-700"><span className="block">{T[s.teacherId]?.name}</span><span className="block">{G[s.groupId]?.name} · {R[s.roomId]?.name}</span></span>
        : <span className="mt-1.5 block w-full space-y-0.5"><Row icon={GraduationCap}>{T[s.teacherId]?.name}</Row><Row icon={Users}>{G[s.groupId]?.name}</Row><Row icon={DoorOpen}>{R[s.roomId]?.name}</Row></span>}
      <span className={`mt-auto pt-2 ${dense ? 'hidden' : ''}`}><span className="inline-block rounded-md bg-surface px-2 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">{s.type}</span></span>
      {s.week && <span className="mt-1.5 flex items-center gap-1 text-sm font-medium text-violet-800"><CalendarClock size={14} className="shrink-0" />Cette semaine</span>}
    </button>
  )
}

/** Un créneau du planning. cell : { day, slot, visible, hidden, blocked, status } */
export default function ScheduleCell({ cell, dimmed, readOnly, onCreate, onOpen, onList }) {
  const { weekConflicts: conflicts } = useData()
  const { day, slot, visible, hidden, blocked } = cell
  const where = slotLabel(day, slot)
  const wrap = `flex h-full min-h-13 md:min-h-28 flex-col gap-1.5 transition-opacity ${dimmed ? 'opacity-25' : ''}`

  // Consultation : créneaux vides non cliquables
  if (readOnly && !visible.length) return blocked
    ? <div className={`${wrap} items-center justify-center rounded-lg border border-slate-200 bg-slate-100 p-2 text-sm text-slate-600`}><Ban size={15} />Non disponible</div>
    : <div className={`${wrap} items-center justify-center rounded-lg border border-dashed border-green-300 bg-green-50/60 text-base font-medium text-green-800`}><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-success" />Libre</span></div>
  if (!visible.length && blocked) return (
    <button type="button" onClick={() => onCreate(day, slot)} aria-label={`${where} : non disponible`} className={`${wrap} w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-100 p-2 text-sm text-slate-600 hover:bg-slate-200`}><Ban size={15} />Non disponible</button>
  )
  if (!visible.length && hidden.length) return (
    <button type="button" onClick={() => onList(day, slot)} aria-label={`${where} : occupé hors sélection`} className={`${wrap} w-full items-center justify-center rounded-lg border border-red-100 bg-surface p-2 text-center text-sm text-slate-600 hover:bg-red-50`}><span className="size-2 rounded-full bg-danger" />{hidden.length > 1 ? `${hidden.length} séances` : 'Occupé'}<span className="text-xs">hors sélection</span></button>
  )
  if (!visible.length) return (
    <button type="button" onClick={() => onCreate(day, slot)} aria-label={`${where} : libre, créer une séance`} className={`group ${wrap} w-full items-center justify-center rounded-lg border border-dashed border-green-300 bg-green-50/60 text-base font-medium text-green-800 hover:border-green-600 hover:bg-green-100`}>
      <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-success group-hover:hidden" /><Plus size={14} className="hidden group-hover:block" />Libre</span>
    </button>
  )
  const shown = visible.length > 2 ? visible.slice(0, 2) : visible
  return (
    <div className={wrap}>
      {shown.map((s) => <SessionCard key={s.id} session={s} dense={visible.length > 1} conflict={!!conflicts.bySession[s.id]} onClick={() => onOpen(s)} />)}
      {visible.length > 2 && <button type="button" onClick={() => onList(day, slot)} className="rounded py-0.5 text-sm font-medium text-secondary hover:bg-violet-50 pointer-coarse:py-2.5">+ {visible.length - 2} autre{visible.length > 3 ? 's' : ''}</button>}
    </div>
  )
}
