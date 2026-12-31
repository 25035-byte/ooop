import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BookOpen, ChevronRight, CircleCheck, ClipboardList, UserPlus } from 'lucide-react'
import ActivityIcon from '../components/common/ActivityIcon'
import { timeAgo } from '../components/common/time'
import { EmptyState, TypeTag } from '../components/common/ui'
import { dueText, isLate, isUpcoming } from '../components/homework/homework'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useAgenda } from '../hooks/useAgenda'
import { DAYS, fmt, groupText, hoursOf, isOnline, plural, slotOf } from '../utils/scheduling'
import { dateOf, shortDate } from '../utils/weeks'

const Statistics = lazy(() => import('../components/dashboard/Statistics'))

/** N'affiche (et ne télécharge) son contenu qu'à l'approche de l'écran. */
function WhenVisible({ children }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(!('IntersectionObserver' in window))
  useEffect(() => {
    if (seen) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { rootMargin: '200px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [seen])
  const wait = <div ref={ref} role="status" aria-label="Chargement des graphiques" className="h-80 animate-pulse rounded-xl bg-slate-100" />
  return seen ? <Suspense fallback={wait}>{children}</Suspense> : wait
}

const H2 = ({ children }) => <h2 className="mb-2 text-[17px] font-bold">{children}</h2>

/** Tableau de bord de la gestion : ce qui attend une action, ce qui se passe maintenant, puis les chiffres. */
export default function Dashboard() {
  const { user, accounts } = useAuth()
  const { teachers, students, rooms, groups, subjects, sessions, yearSessions, conflicts, activities, year, homework, S, T, G, R, teachersOf } = useData()
  const agenda = useAgenda(yearSessions)
  const onsite = rooms.filter((r) => !isOnline(r)), open = onsite.filter((r) => r.status !== 'Maintenance')
  const slot = agenda.live[0] ?? agenda.next
  const here = slot ? agenda.list.filter((s) => s.day === slot.day && s.slot === slot.slot) : []
  const free = open.length - new Set(here.map((s) => s.roomId).filter((id) => open.some((r) => r.id === id))).size
  const waiting = user.role === 'admin' ? accounts.filter((a) => a.pending).length : 0
  const late = homework.filter(isLate), coming = homework.filter(isUpcoming)
  const orphans = subjects.filter((s) => !teachersOf(s.id).length).length
  const n = conflicts.list.length, first = conflicts.list[0]

  const todo = [
    waiting && [UserPlus, 'amber', plural(waiting, 'inscription à valider', 'inscriptions à valider'), 'Étudiants et enseignants qui attendent un accès', '/comptes'],
    n && [AlertTriangle, 'amber', plural(n, 'conflit dans le planning', 'conflits dans le planning'), first.message, `/emplois-du-temps?seance=${first.ids[0]}&semaine=${first.week}`],
    late.length && [ClipboardList, 'red', plural(late.length, 'devoir en retard', 'devoirs en retard'), late.slice(0, 2).map((h) => h.title).join(', '), '/devoirs?vue=retard'],
    orphans && [BookOpen, 'blue', plural(orphans, 'matière sans enseignant', 'matières sans enseignant'), 'À attribuer pour compléter le planning', '/matieres'],
  ].filter(Boolean)
  const TONE = { amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-danger', blue: 'bg-accent-50 text-secondary' }

  const figures = [
    ['Séances', sessions.length, `${fmt(hoursOf(sessions), 0)} h par semaine`, '/emplois-du-temps'], ['Enseignants', teachers.length, `${new Set(sessions.map((s) => s.teacherId)).size} cette semaine`, '/enseignants'],
    ['Étudiants', students.length, 'Fiches enregistrées', '/etudiants'], ['Groupes', groups.length, plural(new Set(groups.map((g) => g.level)).size, 'niveau', 'niveaux'), '/groupes'],
    ['Matières', subjects.length, plural(new Set(subjects.map((s) => s.level)).size, 'niveau', 'niveaux'), '/matieres'], ['Salles', onsite.length, plural(rooms.filter((r) => r.type === 'Laboratoire').length, 'laboratoire'), '/salles'],
  ]
  return (
    <div className="space-y-6">
      <div className="grid gap-6 *:min-w-0 lg:grid-cols-2 lg:gap-8">
        <section aria-label="À traiter">
          <H2>À traiter</H2>
          {todo.length ? <ul className="divide-y divide-line border-y border-line">
            {todo.map(([Icon, tone, title, text, to]) => (
              <li key={title}><Link to={to} className="flex min-h-16 items-center gap-3 py-2.5 hover:bg-slate-50"><span className={`grid size-10 shrink-0 place-items-center rounded-lg ${TONE[tone]}`}><Icon size={19} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="line-clamp-2 text-sm text-muted">{text}</span></span><ChevronRight size={18} className="shrink-0 text-slate-500" /></Link></li>
            ))}
          </ul> : <p className="flex items-center gap-2.5 border-y border-line py-5 text-muted"><CircleCheck size={19} className="text-success" />Tout est à jour.</p>}
        </section>

        <section aria-label="Séances du moment">
          <H2>{!slot ? 'Cette semaine' : agenda.live.length ? `En cours, jusqu’à ${slotOf(slot.slot).end}` : `Prochain créneau : ${slot.day === agenda.today ? 'aujourd’hui' : DAYS[slot.day].toLowerCase()}, ${slotOf(slot.slot).start}`}</H2>
          {slot ? <>
            <ul className="divide-y divide-line border-y border-line">
              {here.slice(0, 4).map((s) => <li key={s.id}><Link to={`/emplois-du-temps?seance=${s.id}&semaine=${agenda.week}`} className="flex min-h-14 items-center gap-3 py-2 hover:bg-slate-50"><span className="w-20 shrink-0 text-sm font-semibold">{R[s.roomId]?.name ?? 'Sans salle'}</span><span className="min-w-0 flex-1"><span className="block truncate font-medium">{S[s.subjectId]?.name}</span><span className="block truncate text-sm text-muted">{groupText(s, G)} · {T[s.teacherId]?.name ?? 'Sans enseignant'}</span></span><TypeTag type={s.type} /></Link></li>)}
            </ul>
            <p className="mt-2 text-sm text-muted">{here.length > 4 && `${plural(here.length - 4, 'autre séance', 'autres séances')}. `}{plural(free, 'salle libre', 'salles libres')} sur {open.length}.</p>
          </> : <p className="border-y border-line py-5 text-muted">{agenda.list.length ? 'Toutes les séances de la semaine sont terminées.' : 'Aucun emploi du temps enregistré pour la semaine en cours. Les chiffres portent sur la dernière semaine planifiée.'}</p>}
        </section>
      </div>

      <nav aria-label="Chiffres clés" className="overflow-hidden rounded-xl border border-line">
        <ul className="-mb-px -mr-px grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
          {figures.map(([label, value, detail, to]) => <li key={label} className="border-b border-r border-line"><Link to={to} className="block h-full px-4 py-3 hover:bg-slate-50 active:bg-slate-100"><span className="flex items-baseline justify-between gap-2"><span className="font-semibold text-slate-700">{label}</span><span className="text-[22px] font-bold leading-7 tabular-nums">{value}</span></span><span className="block text-sm text-muted">{detail}</span></Link></li>)}
        </ul>
      </nav>

      {yearSessions.length === 0
        ? <div className="panel"><EmptyState title={`Aucune séance en ${year}`} text="Créez une première séance ou choisissez une autre année universitaire." action={<Link className="btn-primary" to="/emplois-du-temps?action=nouveau">Nouvelle séance</Link>} /></div>
        : <section aria-label="Statistiques"><H2>Statistiques de la semaine</H2><WhenVisible><Statistics sessions={sessions} rooms={rooms} teachers={teachers} conflicts={conflicts.list} /></WhenVisible></section>}

      <div className="grid gap-6 *:min-w-0 lg:grid-cols-2 lg:gap-8">
        {coming.length > 0 && <section aria-label="Devoirs à venir">
          <H2>Devoirs à venir</H2>
          <ul className="divide-y divide-line border-y border-line">{coming.slice(0, 5).map((h) => <li key={h.id}><Link to={`/devoirs?q=${encodeURIComponent(h.title)}`} className="block py-2.5 hover:bg-slate-50"><span className="block font-medium">{h.title}</span><span className="text-sm text-muted">{S[h.subjectId]?.name} · {shortDate(dateOf(h.due))} · {dueText(h)}</span></Link></li>)}</ul>
        </section>}
        <section aria-label="Activités récentes">
          <H2>Activités récentes</H2>
          {activities.length ? <ul className="space-y-3.5 border-y border-line py-3.5">{activities.slice(0, 6).map((a) => <li key={a.id} className="flex gap-3"><ActivityIcon type={a.type} /><span className="min-w-0"><span className="block wrap-break-word">{a.text}</span><span className="text-sm text-muted">{timeAgo(a.at)}</span></span></li>)}</ul>
            : <p className="border-y border-line py-5 text-muted">Les ajouts, modifications et suppressions apparaîtront ici.</p>}
        </section>
      </div>
    </div>
  )
}
