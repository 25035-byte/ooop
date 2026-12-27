import ResourcePage from '../components/common/ResourcePage'
import { Badge } from '../components/common/ui'
import { useData } from '../context/DataContext'
import { fmt } from '../utils/scheduling'

export default function Subjects() {
  const { sessions, subjects, teachers, groups, T, G } = useData()
  const groupOptions = groups.map((g) => ({ value: g.id, label: g.name }))
  const names = (s) => s.groupIds.map((id) => G[id]?.name).filter(Boolean)
  const options = teachers.map((t) => ({ value: t.id, label: t.name }))
  const count = (s) => sessions.filter((x) => x.subjectId === s.id).length
  return (
    <ResourcePage
      collection="subjects" one="matière" feminine unique="code"
      searchText={(s) => `${s.code} ${s.name} ${T[s.teacherId]?.name ?? ''} ${names(s).join(' ')}`}
      filters={[{ key: 'group', label: 'Groupe', options: groupOptions, test: (s, v) => s.groupIds.includes(v) }, { key: 'teacher', label: 'Enseignant', options, test: (s, v) => s.teacherId === v }, { key: 'prefix', label: 'Domaine', options: [...new Set(subjects.map((s) => s.code.replace(/\d+/g, '')))].sort(), test: (s, v) => s.code.startsWith(v) }]}
      blank={{ code: '', name: '', teacherId: '', weeklyHours: 3, groupIds: [] }}
      fields={[
        { name: 'code', label: 'Code', required: true, placeholder: 'INF101' }, { name: 'name', label: 'Intitulé', required: true },
        { name: 'teacherId', label: 'Enseignant', type: 'select', required: true, options },
        { name: 'weeklyHours', label: 'Heures par semaine', type: 'number', required: true, min: 0.5, rules: { min: { value: 0.5, message: 'Minimum 0,5 h' }, max: { value: 20, message: 'Maximum 20 h' } } },
        { name: 'groupIds', label: 'Groupes associés', type: 'checkboxes', options: groupOptions, full: true },
      ]}
      columns={[
        { key: 'name', label: 'Matière', render: (s) => <span className="font-medium">{s.name}</span> },
        { key: 'code', label: 'Code', render: (s) => <Badge tone="blue">{s.code}</Badge> },
        { key: 'teacher', label: 'Enseignant', sort: (s) => T[s.teacherId]?.name ?? '', render: (s) => T[s.teacherId]?.name ?? <Badge tone="orange">Non attribuée</Badge> },
        { key: 'groups', label: 'Groupes', sort: (s) => names(s).length, render: (s) => (names(s).length ? <div className="flex max-w-56 flex-wrap gap-1">{names(s).map((n) => <Badge key={n}>{n}</Badge>)}</div> : '—') },
        { key: 'weeklyHours', label: 'Heures / sem.', render: (s) => `${fmt(s.weeklyHours)} h` },
        { key: 'count', label: 'Séances planifiées', sort: count, render: count },
      ]}
    />
  )
}
