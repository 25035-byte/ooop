import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, BookOpen, Building2, CalendarCheck, CalendarDays, CheckCircle2, ClipboardList, GraduationCap, UserCheck, Users } from 'lucide-react'
import ActivityIcon from '../components/common/ActivityIcon'
import { timeAgo } from '../components/common/time'
import { Badge, EmptyState } from '../components/common/ui'
import { ConflictChart, DayChart, RoomOccupancyChart, SessionTypeChart, TeacherLoadChart } from '../components/common/charts'
import StatCard from '../components/dashboard/StatCard'
import { useData } from '../context/DataContext'
import { dueText, isLate, isUpcoming } from '../components/homework/homework'
import { dateOf, shortDate } from '../utils/weeks'
import { DAYS, fmt, hoursOf, isOnline, nextSlot, plural, roomOccupancy, slotLabel, teacherLoad } from '../utils/scheduling'

export default function Dashboard() {
  const { teachers, students, rooms, groups, subjects, sessions, yearSessions, conflicts, activities, year, week, homework, S } = useData()
  const n = conflicts.list.length
  const open = rooms.filter((r) => r.status !== 'Maintenance' && !isOnline(r))
  const { day, slot } = nextSlot()
  const busy = new Set(sessions.filter((s) => s.day === day && s.slot === slot && open.some((r) => r.id === s.roomId)).map((s) => s.roomId)).size
  // Sans emploi du temps pour la semaine en cours, les chiffres portent sur la dernière semaine planifiée
  const live = week.current === week.today
  const onsite = rooms.filter((r) => !isOnline(r))
  const used = new Set(sessions.map((s) => s.roomId).filter((id) => onsite.some((r) => r.id === id))).size
  const departments = new Set(teachers.map((t) => t.department).filter(Boolean)).size
  const expected = subjects.reduce((x, y) => x + (Number(y.weeklyHours) || 0) * y.groupIds.length, 0)
  const next = homework.filter(isUpcoming), late = homework.filter(isLate)
  const when = `${DAYS[day]} ${slot}`
  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        <StatCard icon={UserCheck} label="Enseignants" value={teachers.length} detail={departments ? plural(departments, 'département') : `${new Set(sessions.map((s) => s.teacherId)).size} cette semaine-là`} to="/enseignants" />
        <StatCard icon={GraduationCap} tone="blue" label="Étudiants" value={students.length} detail="Tous niveaux" to="/etudiants" />
        <StatCard icon={Building2} tone="green" label="Salles & Labos" value={onsite.length} detail={plural(rooms.filter((r) => r.type === 'Laboratoire').length, 'laboratoire')} to="/salles" />
        <StatCard icon={CalendarDays} label="Séances planifiées" value={sessions.length} detail={`${fmt(hoursOf(sessions), 0)} h par semaine`} to="/emplois-du-temps" />
        <StatCard icon={CalendarCheck} tone="green" label={live ? 'Salles disponibles' : 'Devoirs à venir'} value={live ? open.length - busy : next.length} detail={live ? when : plural(late.length, 'en retard', 'en retard')} to={live ? '/salles' : '/devoirs?vue=venir'} />
        <StatCard icon={Building2} tone="red" label={live ? 'Salles occupées' : 'Salles utilisées'} value={live ? busy : used} detail={live ? when : 'Dans la semaine'} to="/emplois-du-temps" />
        <StatCard icon={Users} tone="amber" label="Groupes" value={groups.length} detail={plural(new Set(groups.map((g) => g.level)).size, 'niveau', 'niveaux')} to="/groupes" />
        <StatCard icon={BookOpen} tone="blue" label="Matières" value={subjects.length} detail={expected ? `${fmt(expected)} h prévues / sem.` : plural(new Set(subjects.map((s) => s.level)).size, 'niveau', 'niveaux')} to="/matieres" />
      </div>

      {yearSessions.length === 0 ? (
        <div className="panel"><EmptyState title={`Aucune séance en ${year}`} text="Créez une première séance ou choisissez une autre année universitaire." action={<Link className="btn-primary" to="/emplois-du-temps?action=nouveau">Nouvelle séance</Link>} /></div>
      ) : (
        <div className="grid min-w-0 gap-3 sm:gap-5 lg:grid-cols-3">
          <DayChart sessions={sessions} className="lg:col-span-2" />
          <SessionTypeChart sessions={sessions} />
          <RoomOccupancyChart data={roomOccupancy(sessions, rooms)} />
          <TeacherLoadChart data={teacherLoad(sessions, teachers)} />
            <section className="panel">
              <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                {n ? <AlertTriangle size={17} className="text-amber-600" /> : <CheckCircle2 size={17} className="text-success" />}
                <h2 className="font-semibold">{n ? `${plural(n, 'conflit')} à traiter` : 'Aucun conflit'}</h2>
              </div>
              {n > 0 ? <ul className="divide-y divide-line">
                {conflicts.list.slice(0, 4).map((c, i) => (
                  <li key={i}><Link to={`/emplois-du-temps?seance=${c.ids[0]}&semaine=${c.week}`} className="block px-4 py-2.5 hover:bg-slate-50"><span className="block">{c.message}</span><span className="text-sm text-muted">{slotLabel(c.day, c.slot)}</span></Link></li>
                ))}
              </ul> : <p className="px-4 py-4 text-muted">Le planning respecte toutes les contraintes.</p>}
              <Link to="/emplois-du-temps" className="flex items-center justify-between border-t border-line px-4 py-3 font-medium text-secondary hover:bg-violet-50">Ouvrir l'emploi du temps<ArrowRight size={16} /></Link>
            </section>
          <ConflictChart conflicts={conflicts.list} />
            <section className="panel flex flex-col">
              <div className="flex items-center gap-2 border-b border-line px-4 py-3"><ClipboardList size={17} className="text-secondary" /><h2 className="font-semibold">Devoirs</h2>{late.length > 0 && <span className="ml-auto"><Badge tone="red">{late.length} en retard</Badge></span>}</div>
              {late.length + next.length ? <ul className="divide-y divide-line">
                {[...late, ...next].slice(0, 5).map((h) => <li key={h.id}><Link to={`/devoirs?q=${encodeURIComponent(h.title)}`} className="block px-4 py-2.5 hover:bg-slate-50"><span className="block font-medium">{h.title}</span><span className={`text-sm ${isLate(h) ? 'text-danger' : 'text-muted'}`}>{S[h.subjectId]?.name} · {shortDate(dateOf(h.due))} · {dueText(h)}</span></Link></li>)}
              </ul> : <p className="px-4 py-4 text-muted">Aucun devoir à remettre.</p>}
              <Link to="/devoirs" className="mt-auto flex items-center justify-between border-t border-line px-4 py-3 font-medium text-secondary hover:bg-violet-50">Ouvrir les devoirs<ArrowRight size={16} /></Link>
            </section>
            <section className="panel">
              <h2 className="border-b border-line px-4 py-3 font-semibold">Activités récentes</h2>
              {activities.length ? <ul className="space-y-3.5 p-4">
                {activities.slice(0, 7).map((a) => <li key={a.id} className="flex gap-3"><ActivityIcon type={a.type} /><span className="min-w-0"><span className="block">{a.text}</span><span className="text-sm text-muted">{timeAgo(a.at)}</span></span></li>)}
              </ul> : <EmptyState title="Aucune activité" />}
            </section>
        </div>
      )}
    </div>
  )
}
