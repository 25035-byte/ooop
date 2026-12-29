import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { plural } from '../../utils/scheduling'
import { dateOf } from '../../utils/weeks'
import { Badge } from '../common/ui'
import { specialtyText } from '../subjects/fields'
import { STATES, homeworkWeek, hours, stateOf } from './homework'

const MAX = 6

/** Devoirs de la semaine affichée dans l'emploi du temps, selon la même sélection. */
export default function HomeworkWeek({ filters, subjectIds }) {
  const { user } = useAuth()
  const { homework, week, S, G, yearSessions } = useData()
  const [open, setOpen] = useState(false)
  const { subjectId, groupId, teacherId, roomId } = filters
  const taught = new Set(yearSessions.filter((s) => s.teacherId === teacherId).map((s) => s.subjectId))
  const list = homework.filter((h) => homeworkWeek(h) === week.key && (!subjectId || h.subjectId === subjectId) && (!groupId || (h.level === G[groupId]?.level && (!h.groupIds.length || h.groupIds.includes(groupId))))
    && (!teacherId || user.role === 'enseignant' || S[h.subjectId].teacherId === teacherId || taught.has(h.subjectId)) && (!roomId || subjectIds.includes(h.subjectId)))
  if (!list.length) return null
  return (
    <section aria-label="Devoirs de la semaine" className="no-print panel p-3 sm:p-4">
      <div className="mb-2 flex items-center gap-2"><ClipboardList size={17} className="shrink-0 text-secondary" /><h2 className="font-semibold">{plural(list.length, 'devoir')} cette semaine</h2><Link to="/devoirs?vue=semaine" className="ml-auto inline-flex items-center whitespace-nowrap font-medium text-secondary hover:underline pointer-coarse:min-h-11">Ouvrir</Link></div>
      <ul className="grid gap-x-8 gap-y-2 md:grid-cols-2">
        {list.slice(0, open ? undefined : MAX).map((h) => {
          const state = STATES[stateOf(h)]
          return (
            <li key={h.id} className="flex min-w-0 items-start gap-3">
              <span className="w-20 shrink-0 text-sm text-muted tabular-nums">{dateOf(h.due).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' })}<br />{h.start && hours(h).replace(/:/g, 'h').replace(/h00/g, 'h')}</span>
              <span className="min-w-0 flex-1 wrap-break-word"><strong className="font-medium">{h.title}</strong><span className="block text-sm text-muted">{[S[h.subjectId].code, h.type, user.role !== 'etudiant' && specialtyText(h)].filter(Boolean).join(' · ')}</span></span>
              <Badge tone={state.tone}>{state.label}</Badge>
            </li>
          )
        })}
      </ul>
      {list.length > MAX && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-2 min-h-9 font-medium text-secondary hover:underline pointer-coarse:min-h-11">{open ? 'Afficher moins' : `Afficher les ${list.length - MAX} autres`}</button>}
    </section>
  )
}
