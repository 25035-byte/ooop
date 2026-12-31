import { Pencil, Trash2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { groupText } from '../../utils/scheduling'
import { dateOf, shortDate } from '../../utils/weeks'
import { useToast } from '../common/Toast'
import { Badge } from '../common/ui'
import { specialtyText } from '../subjects/fields'
import { HOMEWORK_STATUS, STATES, dueText, hours, isExam, isNear, stateOf } from './homework'

const SELECT = { todo: '', doing: 'border-violet-300! bg-violet-50! text-violet-800!', done: 'border-green-300! bg-green-50! text-green-800!' }

/** Une ligne de la liste : le devoir, son statut personnel et ses actions. */
export default function HomeworkItem({ h, onEdit, onDelete }) {
  const { user } = useAuth()
  const { S, G, editsHomework, setHomeworkStatus } = useData()
  const toast = useToast()
  const subject = S[h.subjectId], state = stateOf(h), can = editsHomework(h)
  const facts = [
    user.role === 'etudiant' ? '' : [h.level, specialtyText(h)].join(' · '), h.groupIds.length > 0 && groupText(h, G),
    h.published && `Publié le ${shortDate(dateOf(h.published))}`, h.personal && 'Personnel',
  ].filter(Boolean)
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-start">
      <div className="min-w-0 wrap-break-word">
        <h3 className="text-[17px] font-semibold leading-snug">{h.title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <Badge tone="blue">{subject.code}</Badge><span className="text-slate-700">{subject.name}</span>
          {h.type && <Badge>{h.type}</Badge>}{h.start && <span className="font-semibold tabular-nums">{hours(h)}</span>}
          {(state === 'late' || isExam(h)) && <Badge tone={STATES[state].tone}>{STATES[state].label}</Badge>}
          {isNear(h) && <Badge tone="orange">{dueText(h)}</Badge>}
        </p>
        {facts.length > 0 && <p className="mt-1 text-sm text-muted">{facts.join(' · ')}</p>}
        {h.description && <p className="mt-1.5 max-w-3xl whitespace-pre-wrap text-slate-700">{h.description}</p>}
      </div>
      {!isExam(h) && <select aria-label={`Statut de ${h.title}`} value={h.status} onChange={(e) => { setHomeworkStatus(h.id, e.target.value); toast(`« ${h.title} » : ${STATES[e.target.value].label.toLowerCase()}`) }} className={`field w-36! font-medium max-sm:row-start-2 ${SELECT[h.status]}`}>{HOMEWORK_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>}
      {can && <div className="-mr-2 flex max-sm:col-start-2 max-sm:row-start-1 sm:col-start-3">
        <button type="button" className="btn-icon" aria-label={`Modifier ${h.title}`} title="Modifier" onClick={() => onEdit(h)}><Pencil size={16} /></button>
        <button type="button" className="btn-icon hover:!text-danger" aria-label={`Supprimer ${h.title}`} title="Supprimer" onClick={() => onDelete(h)}><Trash2 size={16} /></button>
      </div>}
    </li>
  )
}
