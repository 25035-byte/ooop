import { AlertTriangle, Ban, CalendarClock, DoorOpen, GraduationCap, Plus, Users } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { groupText, slotLabel } from '../../utils/scheduling'

const TypeTag = ({ children }) => <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">{children}</span>

/** Séances d'une même matière et d'un même type sur un créneau : une ligne par groupe, comme sur les documents de SupNum. */
function CourseCard({ list, onOpen }) {
  const { S, T, G, R, weekConflicts: conflicts } = useData()
  const { subjectId, type } = list[0], subject = S[subjectId]
  const clash = (s) => !!conflicts.bySession[s.id]
  const conflict = list.some(clash), single = list.length === 1
  const label = (s) => `${subject?.name}, ${type}, ${groupText(s, G)}, ${R[s.roomId]?.name ?? 'sans salle'}, ${T[s.teacherId]?.name ?? 'sans enseignant'}, ${slotLabel(s.day, s.slot)}, ${clash(s) ? 'conflit' : 'occupé'}${s.origin ? ', cette semaine seulement' : ''}`
  const Row = ({ icon: Icon, children }) => <span className="flex min-w-0 items-start gap-1.5 text-sm text-slate-700"><Icon size={14} className="mt-[3px] shrink-0 text-slate-500" /><span className="min-w-0 wrap-break-word">{children}</span></span>
  const once = (s) => s.origin && <span className="mt-1 flex items-center gap-1 text-sm font-medium text-violet-800"><CalendarClock size={14} className="shrink-0" />Cette semaine</span>
  const tone = conflict ? 'border-amber-400 bg-amber-50' : 'border-red-200 bg-red-50'
  const hover = conflict ? 'hover:bg-amber-100' : 'hover:bg-red-100'
  const head = <>
    <span className="flex w-full items-start justify-between gap-1.5"><span className="flex items-center gap-1 text-sm text-muted">{conflict && <AlertTriangle size={14} className="shrink-0 text-amber-700" />}{subject?.code}</span><TypeTag>{type}</TypeTag></span>
    <span className="block text-base font-semibold leading-snug wrap-break-word">{subject?.name ?? 'Matière supprimée'}</span>
  </>
  if (single) {
    const s = list[0]
    return (
      <button type="button" onClick={() => onOpen(s)} aria-label={label(s)} className={`flex w-full min-w-0 flex-col rounded-lg border p-2.5 text-left transition active:scale-[0.99] ${tone} ${hover}`}>
        {head}
        <span className="mt-1.5 block w-full space-y-0.5"><Row icon={Users}>{groupText(s, G)}</Row><Row icon={DoorOpen}>{R[s.roomId]?.name ?? 'Sans salle'}</Row><Row icon={GraduationCap}>{T[s.teacherId]?.name ?? 'Sans enseignant'}</Row></span>
        {once(s)}
      </button>
    )
  }
  return (
    <div className={`w-full min-w-0 rounded-lg border p-1 ${tone}`}>
      <div className="px-1.5 pb-1 pt-1.5">{head}</div>
      <ul>
        {list.map((s) => (
          <li key={s.id}><button type="button" onClick={() => onOpen(s)} aria-label={label(s)} className={`block w-full rounded-md px-1.5 py-1 text-left text-sm leading-snug pointer-coarse:min-h-11 ${hover}`}>
            <span className="block"><strong>{groupText(s, G)}</strong> · {R[s.roomId]?.name ?? 'Sans salle'}{clash(s) && <AlertTriangle size={13} className="ml-1 inline text-amber-700" />}</span>
            <span className="block text-slate-700 wrap-break-word">{T[s.teacherId]?.name ?? 'Sans enseignant'}</span>{once(s)}
          </button></li>
        ))}
      </ul>
    </div>
  )
}

/** Un créneau du planning. cell : { day, slot, visible, hidden, blocked, status } */
export default function ScheduleCell({ cell, dimmed, readOnly, onCreate, onOpen, onList }) {
  const { G } = useData()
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
  // Rien n'est masqué : toutes les séances du créneau sont affichées
  const courses = {}
  visible.forEach((s) => (courses[`${s.subjectId}|${s.type}`] ??= []).push(s))
  const cards = Object.values(courses)
  return (
    <div className={wrap}>
      {cards.map((list) => <CourseCard key={list[0].id} onOpen={onOpen} list={[...list].sort((a, b) => groupText(a, G).localeCompare(groupText(b, G), 'fr', { numeric: true }))} />)}
      {!readOnly && <button type="button" onClick={() => onCreate(day, slot)} aria-label={`${where} : ajouter une autre séance`} className="mx-auto grid size-7 place-items-center rounded-full text-slate-500 hover:bg-violet-100 hover:text-secondary pointer-coarse:size-11 print:hidden"><Plus size={15} /></button>}
    </div>
  )
}
