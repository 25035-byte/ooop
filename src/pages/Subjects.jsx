import { useState } from 'react'
import { Clock } from 'lucide-react'
import ResourcePage from '../components/common/ResourcePage'
import { Badge } from '../components/common/ui'
import WeekNav from '../components/common/WeekNav'
import { BLANK_SUBJECT, SPECIALTY_OPTIONS, isCommon, specialtiesOf, specialtyText, subjectFields } from '../components/subjects/fields'
import SubjectHours, { HoursStatus, TypeHours } from '../components/subjects/SubjectHours'
import { RealisedMarks } from '../components/subjects/Realised'
import { useData } from '../context/DataContext'
import { LEVELS } from '../data/mockData'
import { fmtH, hoursOf, plural, subjectHours } from '../utils/scheduling'

export default function Subjects() {
  const { weekSessions: sessions, week, subjects, teachers, groups, T, G, isRealised, plannedLevels, teachersOf } = useData()
  const staff = (s) => teachersOf(s.id).map((id) => T[id].name)
  const groupOptions = groups.map((g) => ({ value: g.id, label: g.name }))
  const names = (s) => s.groupIds.map((id) => G[id]?.name).filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))
  const options = teachers.map((t) => ({ value: t.id, label: t.name }))
  const [viewing, setViewing] = useState(null)
  const hours = Object.fromEntries(subjects.map((s) => [s.id, subjectHours(s, sessions)]))
  const doneHours = (h) => hoursOf(h.sessions.filter((x) => isRealised(x.id, week.key)))
  const totals = (rows) => {
    const sum = (f) => fmtH(rows.reduce((n, s) => n + f(hours[s.id]), 0))
    const cards = [['Prévues', rows.some((s) => hours[s.id].expected != null) ? sum((h) => h.expected ?? 0) : '—'], ['Planifiées', sum((h) => h.planned)], ['Réalisées', sum(doneHours)], ...Object.keys(hours[rows[0]?.id]?.byType ?? {}).map((t) => [t, sum((h) => h.byType[t])])]
    return rows.length > 0 && (
      <section className="panel p-4" aria-label="Total des heures">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 className="font-semibold">Total des heures de la semaine <span className="font-normal text-muted">· {plural(rows.length, 'matière')}, tous groupes</span></h2>
          <div className="max-sm:w-full"><WeekNav /></div>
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
      searchText={(s) => `${s.code} ${s.name} ${staff(s).join(' ')} ${names(s).join(' ')} ${s.level} ${specialtyText(s)} ${specialtiesOf(s).join(' ')}`}
      filters={[{ key: 'level', label: 'Niveau', options: LEVELS, test: (s, v) => s.level === v }, { key: 'specialty', label: 'Spécialité', options: [{ value: 'commun', label: 'Tronc commun' }, ...SPECIALTY_OPTIONS], test: (s, v) => (v === 'commun' ? isCommon(s) : s.specialties.includes(v)) }, { key: 'group', label: 'Groupe', options: groupOptions, test: (s, v) => s.groupIds.includes(v) }, { key: 'teacher', label: 'Enseignant', options, test: (s, v) => teachersOf(s.id).includes(v) }]}
      blank={BLANK_SUBJECT}
      fields={subjectFields({ teachers, groups, plannedLevels })}
      columns={[
        { key: 'name', label: 'Matière', render: (s) => <><span className="block font-medium">{s.name}</span><span className="mt-1 flex flex-wrap gap-1"><Badge tone="blue">{s.code}</Badge></span></> },
        { key: 'level', label: 'Niveau et spécialités', sort: (s) => `${s.level} ${specialtyText(s)}`, render: (s) => <span className="flex max-w-44 flex-wrap items-center gap-1">{s.level ? <Badge tone="blue">{s.level}</Badge> : <Badge tone="orange">Niveau à préciser</Badge>}{isCommon(s) ? <Badge>Tronc commun</Badge> : specialtiesOf(s).map((c) => <Badge key={c} tone="green">{c}</Badge>)}</span> },
        { key: 'teacher', label: 'Enseignant', sort: (s) => staff(s)[0] ?? '', render: (s) => staff(s).length ? <span title={staff(s).join(', ')}>{staff(s).slice(0, 2).join(', ')}{staff(s).length > 2 && <span className="whitespace-nowrap text-muted"> +{staff(s).length - 2}</span>}</span> : <Badge tone="orange">Non attribuée</Badge> },
        { key: 'groups', label: 'Groupes', sort: (s) => names(s).length, render: (s) => (names(s).length ? <div className="flex max-w-56 flex-wrap gap-1">{names(s).map((n) => <Badge key={n}>{n}</Badge>)}</div> : '—') },
        { key: 'planned', label: 'Heures planifiées', sort: (s) => hours[s.id].planned, render: (s) => {
          const h = hours[s.id]
          return <><span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-medium tabular-nums">{fmtH(h.planned)}{h.expected != null && ` / ${fmtH(h.expected)}`}</span><HoursStatus {...h} /></span><span className="mt-0.5 block text-sm text-muted">{s.weeklyHours > 0 && <>{fmtH(s.weeklyHours)} par groupe{h.planned > 0 && ' · '}</>}<TypeHours byType={h.byType} /></span></>
        } },
        { key: 'realised', label: 'Réalisé (1 / 0)', sort: (s) => doneHours(hours[s.id]), render: (s) => <RealisedMarks marks={hours[s.id].sessions.map((x) => isRealised(x.id, week.key))} /> },
      ]}
      extraActions={(s) => <button type="button" className="btn-icon" title="Toutes les heures" aria-label={`Heures de ${s.name}`} onClick={() => setViewing(s)}><Clock size={16} /></button>}
    />
    {viewing && <SubjectHours id={viewing.id} onClose={() => setViewing(null)} />}
  </>
}
