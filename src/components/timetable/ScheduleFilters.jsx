import { useState } from 'react'
import { useData } from '../../context/DataContext'
import { FilterButton, FilterChips, FilterSheet, LabeledSelect } from '../common/Filters'
import SearchBar from '../common/SearchBar'
import { Segmented } from '../common/ui'
import { plural } from '../../utils/scheduling'

const STATUS = [
  { value: 'all', label: 'Tous' }, { value: 'free', label: 'Libres', dot: 'bg-slate-300' },
  { value: 'busy', label: 'Occupés', dot: 'bg-secondary' }, { value: 'conflict', label: 'Conflits', dot: 'bg-warning' },
  { value: 'blocked', label: 'Non disponibles', dot: 'bg-slate-400' },
]
export const NO_FILTERS = { groupId: '', teacherId: '', roomId: '', subjectId: '', q: '', status: 'all' }

export default function ScheduleFilters({ value, onChange, count }) {
  const { groups, teachers, rooms, subjects } = useData()
  const [open, setOpen] = useState(false)
  // Le même intitulé peut exister dans plusieurs niveaux
  const byLevel = subjects.map((s) => ({ id: s.id, name: `${s.level ? `${s.level} · ` : ''}${s.name}` })).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const set = (k) => (v) => onChange({ ...value, [k]: v })
  const reset = () => onChange(NO_FILTERS)
  const selects = [['groupId', 'Groupe', 'Tous les groupes', groups], ['teacherId', 'Enseignant', 'Tous les enseignants', teachers], ['roomId', 'Salle', 'Toutes les salles', rooms], ['subjectId', 'Matière', 'Toutes les matières', byLevel]]
  const options = (all, list) => <><option value="">{all}</option>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</>
  // Le groupe reste visible dans son champ
  const chips = [
    ...selects.filter(([k]) => k !== 'groupId' && value[k]).map(([k, label, , list]) => ({ key: k, label: list.find((x) => x.id === value[k])?.name ?? label, remove: () => set(k)('') })),
    ...(value.q.trim() ? [{ key: 'q', label: `« ${value.q.trim()} »`, remove: () => set('q')('') }] : []),
    ...(value.status !== 'all' ? [{ key: 'status', label: STATUS.find((s) => s.value === value.status).label, remove: () => set('status')('all') }] : []),
  ]

  return (
    <div className="no-print flex flex-col gap-3 md:rounded-xl md:border md:border-line md:p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2.5 md:grid-cols-2 xl:grid-cols-5">
        <SearchBar value={value.q} onChange={set('q')} placeholder="Rechercher…" label="Rechercher une séance" className="max-md:hidden md:col-span-2 xl:col-span-1" />
        {selects.map(([k, label, all, list]) => (
          <select key={k} aria-label={`Filtrer par ${label.toLowerCase()}`} value={value[k]} onChange={(e) => set(k)(e.target.value)} className={`field ${k === 'groupId' ? '' : 'max-md:hidden'} ${value[k] ? 'border-secondary bg-accent-50 font-medium' : ''}`}>{options(all, list)}</select>
        ))}
        <FilterButton active={chips.length} onClick={() => setOpen(true)} className="md:hidden" />
      </div>
      <div className="max-md:hidden"><Segmented label="Statut des créneaux" value={value.status} onChange={set('status')} options={STATUS} /></div>
      <FilterChips items={chips} onReset={reset} />
      {open && (
        <FilterSheet result={`Voir ${plural(count, 'séance')}`} canReset={chips.length > 0} onReset={reset} onClose={() => setOpen(false)}>
          <SearchBar value={value.q} onChange={set('q')} placeholder="Matière, salle, enseignant…" label="Rechercher une séance" />
          {selects.map(([k, label, all, list]) => <LabeledSelect key={k} label={label} value={value[k]} onChange={(e) => set(k)(e.target.value)}>{options(all, list)}</LabeledSelect>)}
          <LabeledSelect label="Statut des créneaux" value={value.status} onChange={(e) => set('status')(e.target.value)}>{STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</LabeledSelect>
        </FilterSheet>
      )}
    </div>
  )
}
