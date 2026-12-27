import { useId } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import Modal from './Modal'

/** Bouton « Filtres » (téléphone), avec le nombre de filtres actifs. */
export function FilterButton({ active, onClick, className = '' }) {
  return (
    <button type="button" className={`btn-outline ${active ? 'border-secondary! text-secondary!' : ''} ${className}`} onClick={onClick}>
      <SlidersHorizontal size={17} />Filtres{active > 0 && ` (${active})`}
    </button>
  )
}

/** Panneau de filtres du téléphone : les choix s'appliquent tout de suite. */
export function FilterSheet({ result, onReset, canReset, onClose, children }) {
  return (
    <Modal size="sm" title="Filtres" onClose={onClose} footer={<>
      <button type="button" className="btn-outline" disabled={!canReset} onClick={onReset}>Réinitialiser</button>
      <button type="button" className="btn-primary" onClick={onClose}>{result}</button>
    </>}><div className="grid gap-4">{children}</div></Modal>
  )
}

export function LabeledSelect({ label, children, ...rest }) {
  const id = useId()
  return <div><label htmlFor={id} className="label">{label}</label><select id={id} className="field" {...rest}>{children}</select></div>
}

/** Filtres actifs, retirables un par un. items : [{ key, label, remove }] */
export function FilterChips({ items, onReset }) {
  if (!items.length) return null
  return (
    <ul aria-label="Filtres actifs" className="flex flex-wrap items-center gap-2">
      {items.map((i) => (
        <li key={i.key}><button type="button" onClick={i.remove} aria-label={`Retirer le filtre ${i.label}`} className="inline-flex h-8 max-w-64 items-center gap-1.5 rounded-full bg-violet-100 pl-3 pr-2 text-sm font-medium text-violet-800 transition-colors hover:bg-violet-200 pointer-coarse:h-11"><span className="truncate">{i.label}</span><X size={14} className="shrink-0" /></button></li>
      ))}
      <li><button type="button" className="px-2 min-h-9 text-sm font-medium text-secondary hover:underline pointer-coarse:min-h-11" onClick={onReset}>Tout effacer</button></li>
    </ul>
  )
}
