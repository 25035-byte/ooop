import { useState } from 'react'
import { Clock } from 'lucide-react'
import ResourcePage from '../components/common/ResourcePage'
import { Badge } from '../components/common/ui'
import SubjectHours, { HoursStatus, TypeHours } from '../components/subjects/SubjectHours'
import { RealisedMarks, WeekNav } from '../components/subjects/Realised'
import { useData } from '../context/DataContext'
import { useWeek } from '../hooks/useWeek'
import { fmtH, hoursOf, plural, subjectHours } from '../utils/scheduling'

export default function Subjects() {
  const { sessions, subjects, teachers, groups, T, G, isRealised } = useData()
  const week = useWeek()
  const groupOptions = groups.map((g) => ({ value: g.id, label: g.name }))
  const names = (s) => s.groupIds.map((id) => G[id]?.name).filter(Boolean)
  const options = teachers.map((t) => ({ value: t.id, label: t.name }))
  const [viewing, setViewing] = useState(null)
  const hours = Object.fromEntries(subjects.map((s) => [s.id, subjectHours(s, sessions)]))
  const doneHours = (h) => hoursOf(h.sessions.filter((x) => isRealised(x.id, week.key)))
  const totals = (rows) => {
    const sum = (f) => fmtH(rows.reduce((n, s) => n + f(hours[s.id]), 0))
    const cards = [['Prévues', sum((h) => h.expected)], ['Planifiées', sum((h) => h.planned)], ['Réalisées', sum(doneHours)], ...Object.keys(hours[rows[0]?.id]?.byType ?? {}).map((t) => [t, sum((h) => h.byType[t])])]
    return rows.length > 0 && (
      <section className="panel p-4" aria-label="Total des heures">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 className="font-semibold">Total des heures par semaine <span className="font-normal text-muted">· {plural(rows.length, 'matière')}, tous groupes</span></h2>
          <div className="max-sm:w-full"><WeekNav week={week} /></div>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {cards.map(([label, v], i) => <div key={label} className={`rounded-xl px-3 py-2.5 ${i === 2 ? 'bg-green-50' : i < 2 ? 'bg-violet-50' : 'bg-slate-50'}`}><dt className="text-sm text-muted">{label}</dt><dd className="text-[17px] font-bold tabular-nums sm:text-xl">{v}</dd></div>)}
        </dl>
      </section>
    )
  }
  return <>
    <ResourcePage
      collection="subjects" one="matière" feminine unique="code" onOpen={setViewing} summary={totals}
      searchText={(s) => `${s.code} ${s.name} ${T[s.teacherId]?.name ?? ''} ${names(s).join(' ')}`}
      filters={[{ key: 'group', label: 'Groupe', options: groupOptions, test: (s, v) => s.groupIds.includes(v) }, { key: 'teacher', label: 'Enseignant', options, test: (s, v) => s.teacherId === v }, { key: 'prefix', label: 'Domaine', options: [...new Set(subjects.map((s) => s.code.replace(/\d+/g, '')))].sort(), test: (s, v) => s.code.startsWith(v) }]}
      blank={{ code: '', name: '', teacherId: '', weeklyHours: 3, groupIds: [] }}
      fields={[
        { name: 'code', label: 'Code', required: true, placeholder: 'INF101' }, { name: 'name', label: 'Intitulé', required: true },
        { name: 'teacherId', label: 'Enseignant', type: 'select', required: true, options },
        { name: 'weeklyHours', label: 'Heures par semaine et par groupe', type: 'number', required: true, min: 0.5, rules: { min: { value: 0.5, message: 'Minimum 0,5 h' }, max: { value: 20, message: 'Maximum 20 h' } } },
        { name: 'groupIds', label: 'Groupes associés', type: 'checkboxes', options: groupOptions, full: true },
      ]}
      columns={[
        { key: 'name', label: 'Matière', render: (s) => <><span className="block font-medium">{s.name}</span><span className="mt-1 block"><Badge tone="blue">{s.code}</Badge></span></> },
        { key: 'teacher', label: 'Enseignant', sort: (s) => T[s.teacherId]?.name ?? '', render: (s) => T[s.teacherId]?.name ?? <Badge tone="orange">Non attribuée</Badge> },
        { key: 'groups', label: 'Groupes', sort: (s) => names(s).length, render: (s) => (names(s).length ? <div className="flex max-w-56 flex-wrap gap-1">{names(s).map((n) => <Badge key={n}>{n}</Badge>)}</div> : '—') },
        { key: 'weeklyHours', label: 'Heures / groupe', render: (s) => fmtH(s.weeklyHours) },
        { key: 'planned', label: 'Heures planifiées', sort: (s) => hours[s.id].planned, render: (s) => {
          const h = hours[s.id]
          return <><span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-medium tabular-nums">{fmtH(h.planned)} / {fmtH(h.expected)}</span><HoursStatus {...h} /></span><span className="mt-0.5 block text-sm text-muted"><TypeHours byType={h.byType} /></span></>
        } },
        { key: 'realised', label: 'Réalisé (1 / 0)', sort: (s) => doneHours(hours[s.id]), render: (s) => <RealisedMarks marks={hours[s.id].sessions.map((x) => isRealised(x.id, week.key))} /> },
      ]}
      extraActions={(s) => <button type="button" className="btn-icon" title="Toutes les heures" aria-label={`Heures de ${s.name}`} onClick={() => setViewing(s)}><Clock size={16} /></button>}
    />
    {viewing && <SubjectHours id={viewing.id} week={week} onClose={() => setViewing(null)} />}
  </>
}
