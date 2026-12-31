import { useEffect, useRef } from 'react'
import { Inbox } from 'lucide-react'

const TONES = {
  green: 'bg-green-50 text-green-800 ring-green-200',
  cyan: 'bg-(--tp-soft) text-(--tp) ring-(--tp-line)',
  red: 'bg-red-50 text-red-800 ring-red-200',
  orange: 'bg-amber-50 text-amber-900 ring-amber-300',
  blue: 'bg-accent-50 text-accent-800 ring-accent-200',
  gray: 'bg-slate-100 text-slate-700 ring-slate-200',
}
export function Badge({ tone = 'gray', children }) {
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${TONES[tone]}`}>{children}</span>
}

/** Étiquette CM, TD ou TP, avec la couleur du type. */
export const TypeTag = ({ type }) => <span className={`chip-type type-${type} bg-(--t-soft) text-(--t) ring-1 ring-inset ring-(--t-line)`}>{type}</span>

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center sm:py-14">
      <span className="grid size-12 place-items-center rounded-xl bg-accent-100 text-secondary"><Icon size={26} strokeWidth={1.7} /></span>
      <p className="mt-4 text-[17px] font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Affiché pendant le chargement d'une page : même découpage que les pages de liste. */
export function PageSkeleton() {
  const bar = 'rounded-lg bg-slate-200'
  return (
    <div role="status" aria-label="Chargement de la page" className="panel animate-pulse overflow-hidden">
      <div className="flex gap-3 border-b border-line p-4"><div className={`h-10 w-72 max-w-[60%] ${bar}`} /><div className={`h-10 w-32 ${bar}`} /></div>
      {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="flex items-center gap-6 border-b border-line px-4 py-5 last:border-0"><div className={`h-4 w-1/3 ${bar}`} /><div className={`h-4 w-1/5 ${bar}`} /><div className={`h-4 w-1/6 max-sm:hidden ${bar}`} /><div className={`ml-auto h-4 w-16 ${bar}`} /></div>)}
    </div>
  )
}

export function Segmented({ value, onChange, options, label }) {
  // Le choix actif reste visible quand la liste défile sur un petit écran
  const box = useRef(null)
  useEffect(() => {
    const b = box.current, on = b.querySelector('[aria-pressed=true]')
    if (on && b.scrollWidth > b.clientWidth) b.scrollTo({ left: on.offsetLeft - (b.clientWidth - on.offsetWidth) / 2 })
  }, [value])
  return (
    <div role="group" aria-label={label} className="relative inline-flex max-w-full rounded-lg max-sm:w-full border border-slate-300 bg-surface p-0.5 scroll-x" ref={box}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap justify-center rounded-md px-2 pointer-coarse:min-w-11 transition-colors max-sm:grow sm:px-3 text-sm font-medium pointer-coarse:h-11 ${value === o.value ? 'bg-brand text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
          {o.dot && <span className={`size-2 rounded-full ${o.dot}`} />}{o.label}
        </button>
      ))}
    </div>
  )
}

/** Barre horizontale simple : part d'un maximum. */
export function Meter({ value, max, over, label }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0
  return (
    <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
      <div className={`h-full rounded-full ${over ? 'bg-danger' : 'bg-brand'} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  )
}
