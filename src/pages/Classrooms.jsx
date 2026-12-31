import { Link } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import ImportRooms from '../components/common/ImportRooms'
import ResourcePage from '../components/common/ResourcePage'
import { Badge, Meter } from '../components/common/ui'
import { useData } from '../context/DataContext'
import { EQUIPMENTS, ROOM_STATUSES, ROOM_TYPES } from '../data/mockData'
import { plural, roomOccupancy } from '../utils/scheduling'

export default function Classrooms() {
  const { sessions, rooms } = useData()
  const occ = Object.fromEntries(roomOccupancy(sessions, rooms).map((r) => [r.id, r.value]))
  return (
    <div className="space-y-4">
      <ImportRooms />
      <ResourcePage
        collection="rooms" one="salle" feminine
        searchText={(r) => `${r.name} ${r.type} ${r.building} ${r.equipment.join(' ')}`}
        filters={[
          { key: 'type', label: 'Type', options: ROOM_TYPES, test: (r, v) => r.type === v }, { key: 'status', label: 'Statut', options: ROOM_STATUSES, test: (r, v) => r.status === v },
          { key: 'capacity', label: 'Capacité', options: [30, 40, 60, 100].map((n) => ({ value: n, label: `${n} places et plus` })), test: (r, v) => r.capacity >= Number(v) },
          { key: 'equipment', label: 'Équipement', options: EQUIPMENTS, test: (r, v) => r.equipment.includes(v) },
        ]}
        blank={{ name: '', type: '', building: '', capacity: null, status: 'Disponible', equipment: [], unavailable: [] }}
        fields={[
          { name: 'name', label: 'Nom de la salle', required: true }, { name: 'building', label: 'Bâtiment' },
          { name: 'type', label: 'Type', type: 'select', options: ROOM_TYPES, required: true },
          { name: 'capacity', label: 'Capacité (places)', type: 'number', hint: 'Facultatif. Sert à vérifier la taille des groupes', min: 1, rules: { min: { value: 1, message: 'Minimum 1 place' }, max: { value: 1000, message: 'Maximum 1000 places' } } },
          { name: 'status', label: 'Statut', type: 'select', options: ROOM_STATUSES, required: true, full: true }, { name: 'equipment', label: 'Équipements', type: 'checkboxes', options: EQUIPMENTS, full: true },
        ]}
        columns={[
          { key: 'name', label: 'Salle', render: (r) => <><span className="block font-medium">{r.name}</span><span className="block text-sm text-muted">{r.building}</span></> },
          { key: 'type', label: 'Type', brief: true }, { key: 'capacity', label: 'Capacité', render: (r) => (r.capacity ? plural(r.capacity, 'place') : '—') },
          { key: 'equipment', label: 'Équipements', sort: (r) => r.equipment.length, render: (r) => (r.equipment.length ? <div className="flex max-w-md flex-wrap gap-1">{r.equipment.map((e) => <Badge key={e}>{e}</Badge>)}</div> : '—') },
          { key: 'occ', label: 'Occupation', sort: (r) => occ[r.id] ?? -1, render: (r) => occ[r.id] == null ? '—' : <div className="max-w-28"><span className="text-sm">{occ[r.id]} %</span><Meter value={occ[r.id]} max={100} label={`Occupation de ${r.name}`} /></div> },
          { key: 'status', label: 'Statut', render: (r) => <Badge tone={r.status === 'Disponible' ? 'green' : 'orange'}>{r.status}</Badge> },
        ]}
        extraActions={(r) => <Link className="btn-icon" title="Emploi du temps" aria-label={`Emploi du temps de ${r.name}`} to={`/emplois-du-temps?salle=${r.id}`}><CalendarDays size={16} /></Link>}
      />
    </div>
  )
}