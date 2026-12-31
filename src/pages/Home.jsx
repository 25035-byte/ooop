import { Link } from 'react-router-dom'
import { ArrowRight, CalendarOff, Check, CircleCheck, DoorOpen, GraduationCap, UserX, Users } from 'lucide-react'
import { useToast } from '../components/common/Toast'
import { Badge, EmptyState, TypeTag } from '../components/common/ui'
import { dueText, isExam, isLate, isNear, isUpcoming, hours } from '../components/homework/homework'
import { RealisedToggle } from '../components/subjects/Realised'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useAgenda, waitText } from '../hooks/useAgenda'
import { DAYS, groupText, plural, slotLabel, slotOf } from '../utils/scheduling'
import { addDays, dateOf, shortDate } from '../utils/weeks'

const Title = ({ children, to, link }) => <div className="mb-1 flex min-h-11 items-center justify-between gap-3"><h2 className="text-[17px] font-bold">{children}</h2>{to && <Link to={to} className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap font-semibold text-secondary hover:underline">{link}<ArrowRight size={16} /></Link>}</div>

/** Accueil de l'étudiant et de l'enseignant : la prochaine séance, la journée, puis ce qui reste à faire. */
export default function Home() {
  const { user } = useAuth()
  const { yearSessions, homework, S, T, G, R, isRealised, setSessionRealised, setHomeworkStatus } = useData()
  const toast = useToast()
  const agenda = useAgenda(yearSessions)
  const teacher = user.role === 'enseignant'
  if (teacher && !T[user.teacherId]) return <div className="panel"><EmptyState icon={UserX} title="Votre compte n'est relié à aucune fiche enseignant" text="Demandez à l'administrateur de le relier." /></div>

  const mine = (s) => !teacher || s.teacherId === user.teacherId
  const list = agenda.list.filter(mine), live = agenda.live.filter(mine)[0]
  const next = live ?? list.find((s) => !agenda.over(s))
  const day = next && !live && next.day !== agenda.today ? next.day : agenda.today
  const today = list.filter((s) => s.day === day)
  const link = (s) => `/emplois-du-temps?seance=${s.id}&semaine=${agenda.week}`
  const who = (s) => (teacher ? groupText(s, G) : T[s.teacherId]?.name ?? 'Enseignant à préciser')
  const starts = next && !live && next.day === agenda.today ? new Date(agenda.now.getFullYear(), agenda.now.getMonth(), agenda.now.getDate(), ...slotOf(next.slot).start.split(':').map(Number)) : null
  const when = !next ? '' : live ? `En cours, jusqu’à ${slotOf(live.slot).end}` : starts ? `Prochaine séance, ${waitText(Math.max(1, Math.round((starts - agenda.now) / 60000)))}` : `Prochaine séance, ${DAYS[next.day].toLowerCase()} ${shortDate(addDays(dateOf(agenda.week), next.day))}`

  const tasks = [...homework.filter(isLate), ...homework.filter(isUpcoming)]
  // Séances déjà terminées cette semaine et encore à 0
  const marks = teacher ? list.filter((s) => agenda.over(s) && !isRealised(s.id, agenda.week)) : []

  return (
    <div className="mx-auto max-w-5xl">
      <p className="mb-3 text-muted first-letter:uppercase">{agenda.now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      {next ? (
        <Link to={link(next)} className="block rounded-xl bg-brand p-4 text-white transition hover:bg-primary active:scale-[0.995] sm:p-5">
          <span className="flex items-center gap-2 text-sm font-semibold text-white/90">{live && <span className="size-2 rounded-full bg-[#5fe08a]" />}{when}</span>
          <span className="mt-1.5 block text-[22px] font-bold leading-7 tracking-tight">{S[next.subjectId]?.name ?? 'Matière supprimée'}</span>
          <span className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
            <span className="text-[26px] font-bold leading-8 tabular-nums">{slotOf(next.slot).start}<span className="text-base font-medium text-white/85"> – {slotOf(next.slot).end}</span></span>
            <span className="flex items-center gap-1.5 text-[17px] font-semibold"><DoorOpen size={18} />{R[next.roomId]?.name ?? 'Salle à préciser'}</span>
            <span className="flex items-center gap-1.5 text-white/90">{teacher ? <Users size={17} /> : <GraduationCap size={17} />}{who(next)} · {next.type}</span>
          </span>
        </Link>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-accent-50 px-4 py-4">
          <CalendarOff size={20} className="shrink-0 text-secondary" />
          <p className="min-w-0 flex-1 basis-52"><strong className="block font-semibold">{list.length ? 'Plus de séance cette semaine' : 'Pas encore d’emploi du temps cette semaine'}</strong><span className="text-muted">{list.length ? 'Vos cours reprennent la semaine prochaine.' : 'Le dernier enregistré reste consultable.'}</span></p>
          <Link to="/emplois-du-temps" className="btn-outline max-sm:w-full">Voir l'emploi du temps</Link>
        </div>
      )}

      <div className="mt-5 grid gap-x-10 gap-y-6 *:min-w-0 lg:grid-cols-2">
        {next && <section aria-label="Séances du jour">
          <Title to="/emplois-du-temps" link="Semaine">{day === agenda.today ? 'Aujourd’hui' : DAYS[day]}</Title>
          <ul className="divide-y divide-line border-y border-line">
            {today.map((s) => {
              const over = agenda.over(s) && day === agenda.today
              return (
                <li key={s.id}><Link to={link(s)} className={`grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-start gap-3 py-3 hover:bg-slate-50 ${s === next ? 'font-semibold' : ''}`}>
                  <span className="tabular-nums leading-5"><span className={`block font-bold ${over ? 'text-muted' : ''}`}>{slotOf(s.slot).start}</span><span className="block text-sm font-normal text-muted">{slotOf(s.slot).end}</span></span>
                  <span className="min-w-0"><span className={`block wrap-break-word ${over ? 'text-muted' : 'font-semibold'}`}>{S[s.subjectId]?.name}</span><span className="block text-sm font-normal text-muted">{R[s.roomId]?.name ?? 'Sans salle'} · {who(s)}{over && ' · terminée'}</span></span>
                  <TypeTag type={s.type} />
                </Link></li>
              )
            })}
          </ul>
        </section>}

        {marks.length > 0 && <section aria-label="Séances à noter">
          <Title to="/matieres" link="Toutes">{plural(marks.length, 'séance')} à noter</Title>
          <ul className="divide-y divide-line border-y border-line">
            {marks.slice(0, 5).map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5"><span className="min-w-0 flex-1"><span className="block font-medium wrap-break-word">{S[s.subjectId]?.name}</span><span className="block text-sm text-muted">{slotLabel(s.day, s.slot)} · {groupText(s, G)}</span></span>
                <RealisedToggle value={0} label={`${S[s.subjectId]?.name}, ${slotLabel(s.day, s.slot)}`} onChange={(v) => { if (v) { setSessionRealised(s.id, agenda.week, 1); toast('Séance notée 1 : réalisée') } }} /></li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">1 : séance enseignée. 0 : non enseignée.</p>
        </section>}

        <section aria-label="Devoirs">
          <Title to="/devoirs" link="Tous">{teacher ? 'Devoirs de mes matières' : 'À rendre'}</Title>
          {tasks.length ? <ul className="divide-y divide-line border-y border-line">
            {tasks.slice(0, 5).map((h) => (
              <li key={h.id} className="flex items-center gap-2 py-1.5">
                {!teacher && !isExam(h) && <button type="button" aria-label={`Marquer terminé : ${h.title}`} onClick={() => { setHomeworkStatus(h.id, 'done'); toast(`« ${h.title} » terminé`) }} className="group -ml-2.5 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-slate-100"><span className="grid size-6 place-items-center rounded-full border-2 border-slate-400 text-transparent group-hover:border-success group-hover:text-green-700"><Check size={15} strokeWidth={3} /></span></button>}
                <Link to={`/devoirs?q=${encodeURIComponent(h.title)}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg py-1 hover:text-secondary">
                  <span className="min-w-0 flex-1"><span className="block font-medium wrap-break-word">{h.title}</span><span className="block text-sm text-muted">{S[h.subjectId]?.name} · {shortDate(dateOf(h.due))}{h.start && `, ${hours(h)}`}</span></span>
                  <Badge tone={isLate(h) ? 'red' : isNear(h) ? 'orange' : 'gray'}>{isLate(h) ? 'En retard' : dueText(h)}</Badge>
                </Link>
              </li>
            ))}
          </ul> : <p className="flex items-center gap-2.5 border-y border-line py-4 text-muted"><CircleCheck size={18} className="text-success" />Rien à rendre pour le moment.</p>}
        </section>
      </div>
    </div>
  )
}
