import { Bar, BarChart, CartesianGrid, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SESSION_TYPES } from '../../data/mockData'
import { CONFLICT_TYPES, DAYS, SLOTS, fmt } from '../../utils/scheduling'
import ChartCard, { C, ChartTip, axis } from './ChartCard'
import { EmptyState, Meter } from './ui'

const label = { fill: 'var(--color-ink)', fontSize: 13, fontWeight: 600 }
// Étiquette en bout de barre, visible aussi pour une valeur nulle
const endLabel = (unit = '') => ({ x, y, width, height, value }) => <text x={Number(x) + Number(width || 0) + 6} y={Number(y) + Number(height) / 2 + 4} {...label}>{value}{unit}</text>
const hover = { fill: 'var(--color-slate-100)' }

export function RoomOccupancyChart({ data, ...rest }) {
  const rows = [...data].sort((a, b) => b.value - a.value)
  return (
    <ChartCard title="Occupation des salles" subtitle="Part des créneaux hebdomadaires utilisés" table={{ head: ['Salle', 'Occupation'], rows: rows.map((r) => [r.name, `${r.value} %`]) }} {...rest}>
      <ResponsiveContainer width="100%" height={Math.max(200, rows.length * 32)}>
        <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 44, top: 0, bottom: 0 }} barSize={14}>
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis type="category" dataKey="name" width={104} {...axis} />
          <Tooltip content={<ChartTip unit=" %" />} cursor={hover} />
          <Bar dataKey="value" name="Occupation" minPointSize={2} fill={C.blue} radius={[0, 4, 4, 0]}><LabelList dataKey="value" content={endLabel(' %')} /></Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function DayChart({ sessions, ...rest }) {
  const rows = DAYS.map((name, d) => ({ name, court: name.slice(0, 3), value: sessions.filter((s) => s.day === d).length }))
  return (
    <ChartCard title="Répartition des séances par jour" subtitle={`Nombre de séances planifiées (${SLOTS.length} créneaux / jour)`} table={{ head: ['Jour', 'Séances'], rows: rows.map((r) => [r.name, r.value]) }} {...rest}>
      <ResponsiveContainer width="100%" height={290}>
        <BarChart data={rows} margin={{ left: -24, right: 4, top: 20, bottom: 0 }} maxBarSize={44} barCategoryGap="32%">
          <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="4 4" />
          <XAxis dataKey="court" {...axis} /><YAxis allowDecimals={false} {...axis} />
          <Tooltip content={<ChartTip />} cursor={hover} labelFormatter={(l) => l} />
          <Bar dataKey="value" name="Séances" fill={C.blue} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function TeacherLoadChart({ data, ...rest }) {
  const rows = [...data].sort((a, b) => b.value - a.value)
  const top = rows[0]?.value || 1 // sans maximum renseigné : comparaison avec le plus chargé
  return (
    <ChartCard title="Charge horaire des enseignants" subtitle="Heures planifiées dans la semaine" table={{ head: ['Enseignant', 'Planifié', 'Maximum'], rows: rows.map((r) => [r.name, `${fmt(r.value)} h`, r.max ? `${fmt(r.max)} h` : '—']) }} {...rest}>
      <ul tabIndex={0} aria-label="Charge par enseignant" className="max-h-80 space-y-3 overflow-y-auto">
        {rows.map((r) => (
          <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
            <span>{r.name}</span>
            <span className="whitespace-nowrap text-right tabular-nums text-muted"><strong className={r.max && r.value > r.max ? 'text-danger' : 'text-ink'}>{fmt(r.value)} h</strong>{r.max && ` / ${fmt(r.max)} h`}</span>
            <span className="col-span-2"><Meter value={r.value} max={r.max ?? top} over={!!r.max && r.value > r.max} label={`Charge de ${r.name}`} /></span>
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}

export function ConflictChart({ conflicts, ...rest }) {
  const rows = Object.entries(CONFLICT_TYPES).map(([k, name]) => ({ name, value: conflicts.filter((c) => c.type === k).length }))
  return (
    <ChartCard title="Conflits par type" subtitle={`${conflicts.length} au total`} table={{ head: ['Type', 'Conflits'], rows: rows.map((r) => [r.name, r.value]) }} {...rest}>
      {conflicts.length ? (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 32 }} barSize={16}>
            <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={112} {...axis} />
            <Tooltip content={<ChartTip />} cursor={hover} />
            <Bar dataKey="value" name="Conflits" minPointSize={2} fill={C.orange} radius={[0, 4, 4, 0]}><LabelList dataKey="value" content={endLabel()} /></Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : <EmptyState title="Aucun conflit" text="Toutes les contraintes sont respectées." />}
    </ChartCard>
  )
}


const TYPE_COLORS = [C.blue, C.green, C.red] // CM, TD, TP : mêmes couleurs que dans l'emploi du temps
export function SessionTypeChart({ sessions, ...rest }) {
  const rows = SESSION_TYPES.map((name, i) => ({ name, value: sessions.filter((s) => s.type === name).length, fill: TYPE_COLORS[i] }))
  return (
    <ChartCard title="Types de séances" subtitle="Cours magistraux, travaux dirigés et pratiques" table={{ head: ['Type', 'Séances'], rows: rows.map((r) => [r.name, r.value]) }} {...rest}>
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie data={rows} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="90%" paddingAngle={3} stroke="none" animationBegin={0} animationDuration={400} />
          <Tooltip content={<ChartTip />} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
        {rows.map((r) => <li key={r.name} className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm" style={{ background: r.fill }} />{r.name} <strong>{r.value}</strong></li>)}
      </ul>
    </ChartCard>
  )
}
