import { Link } from 'react-router-dom'
import { CalendarDays, UserRound } from 'lucide-react'
import ResourcePage from '../components/common/ResourcePage'
import { Badge } from '../components/common/ui'
import { useData } from '../context/DataContext'
import { LEVELS, SPECIALTIES } from '../data/mockData'
import { fmt, hoursOf, plural } from '../utils/scheduling'

export default function Groups() {
  const { sessions, students } = useData()
  const enrolled = (g) => students.filter((s) => s.groupId === g.id).length
  const hours = (g) => hoursOf(sessions.filter((s) => s.groupId === g.id))
  return (
    <ResourcePage
      collection="groups" one="groupe" searchText={(g) => `${g.name} ${g.specialty} ${g.level}`}
      filters={[{ key: 'level', label: 'Niveau', options: LEVELS, test: (g, v) => g.level === v }, { key: 'specialty', label: 'Spécialité', options: SPECIALTIES, test: (g, v) => g.specialty === v }]}
      blank={{ name: '', specialty: '', level: '', students: 30 }}
      fields={[
        { name: 'name', label: 'Nom du groupe', required: true, placeholder: 'L2-DSI' }, { name: 'level', label: 'Niveau', type: 'select', options: LEVELS, required: true },
        { name: 'specialty', label: 'Spécialité', type: 'select', options: SPECIALTIES, required: true, full: true },
        { name: 'students', label: "Nombre d'étudiants prévu", hint: 'Sert à vérifier la capacité des salles', type: 'number', required: true, min: 1, rules: { min: { value: 1, message: 'Minimum 1 étudiant' }, max: { value: 500, message: 'Maximum 500 étudiants' } } },
      ]}
      columns={[
        { key: 'name', label: 'Groupe', render: (g) => <span className="font-medium">{g.name}</span> }, { key: 'level', label: 'Niveau', render: (g) => <Badge tone="blue">{g.level}</Badge> },
        { key: 'specialty', label: 'Spécialité' }, { key: 'students', label: 'Effectif', render: (g) => <><span className="block">{plural(g.students, 'étudiant')}</span><span className="block text-[13px] text-muted">{plural(enrolled(g), 'inscrit')}</span></> }, { key: 'hours', label: 'Volume planifié', sort: hours, render: (g) => `${fmt(hours(g))} h / sem.` },
      ]}
      extraActions={(g) => <><Link className="btn-icon" title="Étudiants" aria-label={`Étudiants de ${g.name}`} to={`/etudiants?q=${encodeURIComponent(g.name)}`}><UserRound size={16} /></Link><Link className="btn-icon" title="Emploi du temps" aria-label={`Emploi du temps de ${g.name}`} to={`/emplois-du-temps?groupe=${g.id}`}><CalendarDays size={16} /></Link></>}
    />
  )
}
