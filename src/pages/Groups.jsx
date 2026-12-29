import { Link } from 'react-router-dom'
import { CalendarDays, UserRound } from 'lucide-react'
import ResourcePage from '../components/common/ResourcePage'
import GroupsByLevel from '../components/groups/GroupsByLevel'
import { useData } from '../context/DataContext'
import { LEVELS } from '../data/mockData'
import { fmt, hoursOf, plural } from '../utils/scheduling'

export default function Groups() {
  const { sessions, students, groups, subjects, plannedLevels } = useData()
  const enrolled = (g) => students.filter((s) => s.groupId === g.id).length
  const hours = (g) => hoursOf(sessions.filter((s) => s.groupIds.includes(g.id)))
  return (
    <ResourcePage
      collection="groups" one="groupe" searchText={(g) => `${g.name} ${g.level}`}
      filters={[{ key: 'level', label: 'Niveau', options: LEVELS, test: (g, v) => g.level === v }]}
      blank={{ name: '', level: '', students: null }}
      fields={[
        { name: 'level', label: 'Niveau', type: 'select', options: LEVELS, required: true, rules: { validate: (v, all) => {
          const other = all.id ? plannedLevels('groups', all.id).filter((l) => l !== v) : []
          return !other.length || `Ce groupe a des séances de matières de ${other.join(' et ')}. Modifiez-les ou supprimez-les d'abord.`
        } } },
        { name: 'name', label: 'Nom du groupe', required: true, placeholder: 'L2-G1' },
        { name: 'students', label: "Nombre d'étudiants prévu", hint: 'Facultatif. Sert à vérifier la capacité des salles', type: 'number', min: 1, rules: { min: { value: 1, message: 'Minimum 1 étudiant' }, max: { value: 500, message: 'Maximum 500 étudiants' } } },
      ]}
      columns={[{ key: 'name', label: 'Groupe' }]}
      renderList={(list) => <GroupsByLevel {...list} groups={groups} subjects={subjects} details={(g) => [g.students > 0 && plural(g.students, 'étudiant'), enrolled(g) > 0 && enrolled(g) !== Number(g.students) && plural(enrolled(g), 'inscrit'), `${fmt(hours(g))} h / sem.`].filter(Boolean).join(' · ')} />}
      extraActions={(g) => <><Link className="btn-icon" title="Étudiants" aria-label={`Étudiants de ${g.name}`} to={`/etudiants?q=${encodeURIComponent(g.name)}`}><UserRound size={16} /></Link><Link className="btn-icon" title="Emploi du temps" aria-label={`Emploi du temps de ${g.name}`} to={`/emplois-du-temps?groupe=${g.id}`}><CalendarDays size={16} /></Link></>}
    />
  )
}
