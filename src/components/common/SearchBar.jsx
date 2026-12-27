import { Search, X } from 'lucide-react'

export default function SearchBar({ value, onChange, placeholder = 'Rechercher…', label = placeholder, className = '', ...rest }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input type="text" className="field !pl-9 !pr-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} {...rest} />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Effacer la recherche" className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-2 text-slate-400 hover:text-ink"><X size={14} /></button>
      )}
    </div>
  )
}
