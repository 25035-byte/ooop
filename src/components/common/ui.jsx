import { Inbox } from 'lucide-react'

const TONES = {
  green: 'bg-green-50 text-green-800 ring-green-200',
  red: 'bg-red-50 text-red-800 ring-red-200',
  orange: 'bg-amber-50 text-amber-900 ring-amber-300',
  blue: 'bg-violet-50 text-violet-800 ring-violet-200',
  gray: 'bg-slate-100 text-slate-700 ring-slate-200',
}
export function Badge({ tone = 'gray', children }) {
  return <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${TONES[tone]}`}>{children}</span>
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <Icon size={28} strokeWidth={1.5} className="text-slate-400" />
      <p className="mt-3 font-medium">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[13px] text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Chargement de la page" className="animate-pulse space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-20 rounded-lg bg-slate-200/70" />)}</div>
      <div className="h-80 rounded-lg bg-slate-200/70" />
    </div>
  )
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-md border border-slate-300 bg-surface p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={`inline-flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded px-3 text-[13px] font-medium pointer-coarse:h-10 ${value === o.value ? 'bg-secondary text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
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
    <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
      <div className={`h-full rounded-full ${over ? 'bg-danger' : 'bg-secondary'}`} style={{ width: `${pct}%` }} />
    </div>
  )
}
