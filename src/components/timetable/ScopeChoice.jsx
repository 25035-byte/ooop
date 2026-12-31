import { useData } from '../../context/DataContext'
import { weekLabel } from '../common/time'

/** Portée d'un changement : la semaine affichée ou toutes les semaines. */
export default function ScopeChoice({ label, value, onChange }) {
  const { week } = useData()
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {[['week', 'Cette semaine seulement', weekLabel(week.monday)], ['all', 'Toutes les semaines', "Toute l'année universitaire"]].map(([v, title, sub]) => (
          <label key={v} className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 ${value === v ? 'border-secondary bg-violet-50' : 'border-slate-300 hover:bg-slate-50'}`}>
            <input type="radio" name="portee" value={v} checked={value === v} onChange={() => onChange(v)} className="mt-0.5 size-4.5 shrink-0 accent-brand" />
            <span className="min-w-0"><span className="block font-medium">{title}</span><span className="block text-sm text-muted">{sub}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
