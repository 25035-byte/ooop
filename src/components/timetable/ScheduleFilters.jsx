import { useState } from 'react'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useData } from '../../context/DataContext'
import SearchBar from '../common/SearchBar'
import { Segmented } from '../common/ui'

const STATUS = [
  { value: 'all', label: 'Tous' }, { value: 'free', label: 'Libres', dot: 'bg-success' },
  { value: 'busy', label: 'Occupés', dot: 'bg-danger' }, { value: 'conflict', label: 'Conflits', dot: 'bg-warning' },
  { value: 'blocked', label: 'Non disponibles', dot: 'bg-slate-400' },
]
export const NO_FILTERS = { groupId: '', teacherId: '', roomId: '', subjectId: '', q: '', status: 'all' }

export default function ScheduleFilters({ value, onChange }) {
  const { groups, teachers, rooms, subjects } = useData()
  const set = (k) => (v) => onChange({ ...value, [k]: v })
  const selects = [['groupId', 'Groupe', 'Tous les groupes', groups], ['teacherId', 'Enseignant', 'Tous les enseignants', teachers], ['roomId', 'Salle', 'Toutes les salles', rooms], ['subjectId', 'Matière', 'Toutes les matières', subjects]]
  const [open, setOpen] = useState(false) // téléphone : seul le groupe reste visible
  const active = ['teacherId', 'roomId', 'subjectId', 'q'].filter((k) => value[k]).length + (value.status !== 'all')
  const fold = open ? 'max-md:order-1' : 'max-md:hidden'
  const dirty = Object.keys(NO_FILTERS).some((k) => value[k] !== NO_FILTERS[k])
  return (
    <div className="no-print panel flex flex-col gap-3 p-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        {selects.map(([k, label, all, list]) => (
          <select key={k} aria-label={`Filtrer par ${label.toLowerCase()}`} value={value[k]} onChange={(e) => set(k)(e.target.value)} className={`field ${k === 'groupId' ? '' : fold} ${value[k] ? 'border-secondary bg-violet-50 font-medium' : ''}`}>
            <option value="">{all}</option>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        ))}
        <button type="button" className={`btn-outline md:hidden ${active ? 'border-secondary! text-secondary!' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={16} />Filtres{active > 0 && ` (${active})`}</button>
        <SearchBar value={value.q} onChange={set('q')} placeholder="Rechercher une séance" className={`col-span-2 lg:col-span-1 ${fold}`} />
      </div>
      <div className={`flex flex-wrap items-center gap-2 ${open ? "" : "max-md:hidden"}`}>
        <Segmented label="Statut des créneaux" value={value.status} onChange={set('status')} options={STATUS} />
        {dirty && <button type="button" className="btn text-secondary hover:bg-violet-50" onClick={() => onChange(NO_FILTERS)}><RotateCcw size={14} />Réinitialiser</button>}
      </div>
    </div>
  )
}
