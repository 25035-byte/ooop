import { AlertTriangle, Ban, CalendarClock, DoorOpen, GraduationCap, Plus, Users } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { groupText, slotLabel } from '../../utils/scheduling'
import { TypeTag } from '../common/ui'

/** Repère de la séance en cours ou de la prochaine. */
const Moment = ({ live }) => <span className={`mb-1.5 inline-flex w-fit items-center gap-1.5 rounded px-1.5 py-0.5 text-xs font-bold ${live ? 'bg-green-700 text-white dark:bg-green-300 dark:text-ink' : 'bg-brand text-white'}`}>{live && <span className="size-1.5 rounded-full bg-current" />}{live ? 'En cours' : 'Prochaine séance'}</span>

/** Séances d'une même matière et d'un même type sur un créneau : une ligne par groupe, comme sur les documents de SupNum. */
function CourseCard({ list, onOpen, live, next }) {
  const { S, T, G, R, weekConflicts: conflicts } = useData()
  const { subjectId, type } = list[0], subject = S[subjectId]
  const clash = (s) => !!conflicts.bySession[s.id]
  const conflict = list.some(clash), single = list.length === 1
  // Complète le texte visible pour les lecteurs d'écran
  const Extra = ({ s, name }) => <span className="sr-only">{name && `, ${subject?.name}, ${type}`}, {slotLabel(s.day, s.slot)}{clash(s) && ', conflit'}</span>
  const Row = ({ icon: Icon, strong, children }) => <span className={`flex min-w-0 items-start gap-1.5 text-sm ${strong ? 'font-semibold text-ink' : 'text-slate-700'}`}><Icon size={14} className="mt-[3px] shrink-0 text-slate-500" /><span className="min-w-0 wrap-break-word">{children}</span></span>
  const once = (s) => s.origin && <span className="mt-1 flex items-center gap-1 text-sm font-medium text-accent-800"><CalendarClock size={14} className="shrink-0" />Cette semaine</span>
  const now = list.some((s) => live?.has(s.id)), soon = !now && list.some((s) => next?.has(s.id))
  const tone = `type-${type} ${conflict ? 'border-amber-400 bg-amber-50' : 'border-(--t-line) bg-(--t-soft)'} ${now ? 'ring-2 ring-success' : soon ? 'ring-2 ring-secondary' : ''}`
  const hover = conflict ? 'hover:bg-amber-100' : 'hover:brightness-[0.97] dark:hover:brightness-125'
  const head = <>
    {(now || soon) && <Moment live={now} />}
    <span className="flex w-full items-start justify-between gap-1.5"><span className="flex items-center gap-1 text-sm text-muted">{conflict && <AlertTriangle size={14} className="shrink-0 text-amber-700" />}{subject?.code}</span><TypeTag type={type} /></span>
    <span className="block text-base font-semibold leading-snug wrap-break-word">{subject?.name ?? 'Matière supprimée'}</span>
  </>
  if (single) {
    const s = list[0]
    return (
      <button type="button" data-session={s.id} onClick={() => onOpen(s)} className={`flex w-full min-w-0 flex-col rounded-lg border p-2.5 text-left transition active:scale-[0.99] ${tone} ${hover}`}>
        {head}
        <span className="mt-1.5 block w-full space-y-0.5"><Row icon={DoorOpen} strong>{R[s.roomId]?.name ?? 'Sans salle'}</Row><Row icon={GraduationCap}>{T[s.teacherId]?.name ?? 'Sans enseignant'}</Row><Row icon={Users}>{groupText(s, G)}</Row></span>
        {once(s)}<Extra s={s} />
      </button>
    )
  }
  return (
    <div className={`w-full min-w-0 rounded-lg border p-1 ${tone}`}>
      <div className="px-1.5 pb-1 pt-1.5">{head}</div>
      <ul className="divide-y divide-(--t-line)">
        {list.map((s) => (
          <li key={s.id}><button type="button" data-session={s.id} onClick={() => onOpen(s)} className={`block w-full px-1.5 py-1.5 text-left text-sm leading-snug hover:bg-surface pointer-coarse:min-h-11`}>
            <span className="block"><strong>{groupText(s, G)}</strong> · {R[s.roomId]?.name ?? 'Sans salle'}{clash(s) && <AlertTriangle size={13} className="ml-1 inline text-amber-700" />}</span>
            <span className="block text-slate-700 wrap-break-word">{T[s.teacherId]?.name ?? 'Sans enseignant'}</span>{once(s)}<Extra s={s} name />
          </button></li>
        ))}
      </ul>
    </div>
  )
}

/** Un créneau du planning. cell : { day, slot, visible, hidden, blocked, status } */
export default function ScheduleCell({ cell, dimmed, readOnly, live, next, onCreate, onOpen, onList }) {
  const { G } = useData()
  const { day, slot, visible, hidden, blocked } = cell
  const where = slotLabel(day, slot)
  const wrap = `flex h-full flex-col @min-[940px]:min-h-24 gap-1.5 transition-opacity ${dimmed ? 'opacity-25' : ''}`

  // Consultation : créneaux vides non cliquables
  if (readOnly && !visible.length) return blocked
    ? <div className={`${wrap} justify-center text-sm text-muted @min-[940px]:items-center`}><span className="flex items-center gap-1.5"><Ban size={14} />Non disponible</span></div>
    : <div className={`${wrap} justify-center text-sm text-muted @min-[940px]:items-center`}>Libre</div>
  if (!visible.length && blocked) return (
    <button type="button" onClick={() => onCreate(day, slot)} aria-label={`${where} : Non disponible`} className={`${wrap} min-h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-100 p-2 text-sm text-slate-600 hover:bg-slate-200`}><Ban size={15} />Non disponible</button>
  )
  if (!visible.length && hidden.length) return (
    <button type="button" onClick={() => onList(day, slot)} title={where} className={`${wrap} w-full items-center justify-center rounded-lg border border-line bg-slate-50 p-2 text-center text-sm text-slate-600 hover:bg-slate-100`}><span>{hidden.length > 1 ? `${hidden.length} séances` : 'Occupé'} hors sélection</span></button>
  )
  if (!visible.length) return (
    <button type="button" onClick={() => onCreate(day, slot)} aria-label={`Libre, ${where} : créer une séance`} className={`group ${wrap} min-h-11 w-full items-center justify-center rounded-lg border border-dashed border-slate-300 text-sm font-medium text-slate-600 hover:border-green-600 hover:bg-green-50 hover:text-green-800`}>
      <span className="flex items-center gap-1.5"><Plus size={14} className="text-green-700" />Libre</span>
    </button>
  )
  // Rien n'est masqué : toutes les séances du créneau sont affichées
  const courses = {}
  visible.forEach((s) => (courses[`${s.subjectId}|${s.type}`] ??= []).push(s))
  const cards = Object.values(courses)
  return (
    <div className={wrap}>
      {cards.map((list) => <CourseCard key={list[0].id} onOpen={onOpen} live={live} next={next} list={[...list].sort((a, b) => groupText(a, G).localeCompare(groupText(b, G), 'fr', { numeric: true }))} />)}
      {!readOnly && <button type="button" onClick={() => onCreate(day, slot)} aria-label={`${where} : ajouter une autre séance`} className="mx-auto grid size-7 place-items-center rounded-lg text-slate-500 hover:bg-accent-100 hover:text-secondary pointer-coarse:size-11 print:hidden"><Plus size={15} /></button>}
    </div>
  )
}
