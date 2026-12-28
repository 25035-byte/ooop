import { BookOpen, UserX } from 'lucide-react'
import { Badge, EmptyState, Meter } from '../components/common/ui'
import WeekNav from '../components/common/WeekNav'
import { SessionMarks } from '../components/subjects/Realised'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { fmtH, hoursOf } from '../utils/scheduling'

/** Page « Matières » de l'enseignant : il note 1 ou 0 pour chacune de ses séances. */
export default function MySubjects() {
  const { user } = useAuth()
  const { weekSessions, yearSessions, week, S, T, isRealised, realisedHours } = useData()
  const all = yearSessions.filter((s) => s.teacherId === user.teacherId)
  const own = weekSessions.filter((s) => s.teacherId === user.teacherId)
  const ids = [...new Set(own.map((s) => s.subjectId))].sort((a, b) => (S[a]?.name ?? '').localeCompare(S[b]?.name ?? '', 'fr'))

  if (!T[user.teacherId]) return <div className="panel"><EmptyState icon={UserX} title="Votre compte n'est relié à aucune fiche enseignant" text="Demandez à l'administrateur de le relier." /></div>
  if (!all.length) return <div className="panel"><EmptyState icon={BookOpen} title="Aucune séance cette année" text="Vos matières apparaîtront ici dès qu'une séance sera planifiée." /></div>

  const planned = hoursOf(own), done = hoursOf(own.filter((s) => isRealised(s.id, week.key)))
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="panel p-4" aria-label="Ma semaine">
        <WeekNav />
        <p className="mt-2 text-center text-muted">{!own.length ? 'Aucune séance cette semaine.' : week.markable ? <>Touchez <strong className="text-ink">1</strong> si vous avez enseigné la séance, <strong className="text-ink">0</strong> sinon.</> : 'Semaine à venir : vous pourrez noter vos séances à partir du lundi.'}</p>
        <div className="mb-1.5 mt-4 flex justify-between gap-3"><span className="font-medium">Heures réalisées</span><span className="font-semibold tabular-nums">{fmtH(done)} / {fmtH(planned)}</span></div>
        <Meter value={done} max={planned} label="Heures réalisées cette semaine" />
      </section>
      {ids.map((id) => {
        const list = own.filter((s) => s.subjectId === id)
        return (
          <section key={id} className="panel p-4">
            <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="text-[17px] font-bold">{S[id]?.name ?? 'Matière supprimée'}</h2>{S[id] && <Badge tone="blue">{S[id].code} · {S[id].level}</Badge>}
              <span className="text-sm text-muted sm:ml-auto">Total de l'année : {fmtH(realisedHours(all.filter((s) => s.subjectId === id)))}</span>
            </div>
            <SessionMarks sessions={list} week={week} />
          </section>
        )
      })}
    </div>
  )
}
