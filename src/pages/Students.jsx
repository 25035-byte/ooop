import ResourcePage from '../components/common/ResourcePage'
import { Badge } from '../components/common/ui'
import { useData } from '../context/DataContext'
import { LEVELS, TRACKS } from '../data/mockData'

export default function Students() {
  const { groups, G } = useData()
  const options = groups.map((g) => ({ value: g.id, label: g.name }))
  return (
    <ResourcePage
      collection="students" one="étudiant" unique="code"
      searchText={(s) => `${s.name} ${s.code} ${s.email} ${G[s.groupId]?.name ?? ''}`}
      filters={[
        { key: 'group', label: 'Groupe', options, test: (s, v) => s.groupId === v },
        { key: 'track', label: 'Filière', options: TRACKS, test: (s, v) => G[s.groupId]?.specialty === v },
        { key: 'level', label: 'Niveau', options: LEVELS, test: (s, v) => G[s.groupId]?.level === v },
      ]}
      blank={{ code: '', name: '', email: '', groupId: '' }}
      fields={[
        { name: 'name', label: 'Nom complet', required: true, full: true }, { name: 'code', label: 'Matricule', required: true, placeholder: '26300' },
        { name: 'groupId', label: 'Groupe', type: 'select', options, required: true }, { name: 'email', label: 'E-mail', type: 'email', required: true, full: true },
      ]}
      columns={[
        { key: 'name', label: 'Étudiant', render: (s) => <><span className="block font-medium">{s.name}</span><span className="block text-sm text-muted">{s.email}</span></> },
        { key: 'code', label: 'Matricule' },
        { key: 'group', label: 'Groupe', sort: (s) => G[s.groupId]?.name ?? '', render: (s) => (G[s.groupId] ? <Badge tone="blue">{G[s.groupId].name}</Badge> : <Badge tone="orange">Sans groupe</Badge>) },
        { key: 'level', label: 'Niveau', sort: (s) => G[s.groupId]?.level ?? '', render: (s) => G[s.groupId]?.level ?? '—' },
        { key: 'specialty', label: 'Filière', sort: (s) => G[s.groupId]?.specialty ?? '', render: (s) => G[s.groupId]?.specialty ?? '—' },
      ]}
    />
  )
}
