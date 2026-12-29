import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { plural } from '../../utils/scheduling'
import { dateOf } from '../../utils/weeks'
import { Badge } from '../common/ui'
import { homeworkWeek, isLate } from './homework'

/** Devoirs à remettre pendant la semaine affichée dans l'emploi du temps. */
export default function HomeworkWeek({ subjectIds }) {
  const { homework, week, S } = useData()
  const list = homework.filter((h) => homeworkWeek(h) === week.key && (!subjectIds || subjectIds.includes(h.subjectId)))
  if (!list.length) return null
  return (
    <section aria-label="Devoirs de la semaine" className="no-print panel p-3 sm:p-4">
      <div className="mb-2 flex items-center gap-2"><ClipboardList size={17} className="text-secondary" /><h2 className="font-semibold">{plural(list.length, 'devoir')} à remettre cette semaine</h2><Link to="/devoirs?vue=semaine" className="ml-auto font-medium text-secondary hover:underline">Voir</Link></div>
      <ul className="grid gap-x-6 gap-y-1 md:grid-cols-2">
        {list.map((h) => <li key={h.id} className="flex min-w-0 items-baseline gap-2"><span className="w-24 shrink-0 text-sm text-muted">{dateOf(h.due).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</span><span className="min-w-0 flex-1"><strong className="font-medium">{h.title}</strong> <span className="text-muted">· {S[h.subjectId]?.name}</span></span>{h.status === 'done' ? <Badge tone="green">Terminé</Badge> : isLate(h) && <Badge tone="red">En retard</Badge>}</li>)}
      </ul>
    </section>
  )
}
