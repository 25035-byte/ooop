import { useState } from 'react'
import { BarChart3, Table2 } from 'lucide-react'

export const C = { blue: 'var(--chart-blue)', green: 'var(--chart-green)', red: 'var(--chart-red)', orange: 'var(--chart-orange)', grid: 'var(--color-line)', text: 'var(--color-muted)' }
export const axis = { tick: { fill: C.text, fontSize: 13 }, axisLine: false, tickLine: false }

export function ChartTip({ active, payload, label, unit = '' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="panel px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{label ?? payload[0].name}</p>
      {payload.map((p) => (
        <p key={p.dataKey ?? p.name} className="mt-0.5 flex items-center gap-2 text-muted">
          <span className="size-2 rounded-sm" style={{ background: p.payload?.fill ?? p.color }} />{label != null && p.name} <strong className="ml-auto pl-3 text-ink">{p.value}{unit}</strong>
        </p>
      ))}
    </div>
  )
}

/** Carte de graphique avec bascule vers les données en tableau. table : { head, rows } */
export default function ChartCard({ title, subtitle, table, children, className = '', legend }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <section className={`panel flex min-w-0 flex-col p-4 sm:p-5 ${className}`}>
      <div className="mb-4 flex items-start gap-3">
        <div className="min-w-0 flex-1"><h2 className="text-[17px] font-bold">{title}</h2>{subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}</div>
        <button type="button" className="btn-icon -mr-2 -mt-2" onClick={() => setAsTable(!asTable)} title={asTable ? 'Voir le graphique' : 'Voir les données'} aria-label={`${title} : ${asTable ? 'voir le graphique' : 'voir les données'}`}>{asTable ? <BarChart3 size={16} /> : <Table2 size={16} />}</button>
      </div>
      {asTable ? (
        <div tabIndex={0} role="group" aria-label={title} className="max-h-72 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-slate-600"><tr>{table.head.map((h, i) => <th key={h} className={`px-3 py-2 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={`px-3 py-1.5 ${j ? 'text-right' : ''}`}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : <>
        {legend && <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">{legend.map(([l, c]) => <li key={l} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: c }} />{l}</li>)}</ul>}
        {children}
      </>}
    </section>
  )
}
