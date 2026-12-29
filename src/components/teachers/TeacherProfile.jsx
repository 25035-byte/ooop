import { Link } from 'react-router-dom'
import { Mail, Phone } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { DAYS, SLOTS, fmt, hoursOf, slotKey } from '../../utils/scheduling'
import Modal from '../common/Modal'
import { Badge, Meter } from '../common/ui'

/** Fiche d'un enseignant : charge, matières et disponibilités modifiables. */
export default function TeacherProfile({ id, onClose }) {
  const { sessions, subjects, save, T, canEdit, teachersOf } = useData()
  const t = T[id]
  const toggle = (k) => save('teachers', { ...t, unavailable: t.unavailable.includes(k) ? t.unavailable.filter((x) => x !== k) : [...t.unavailable, k] })
  const mine = sessions.filter((s) => s.teacherId === t.id)
  const h = hoursOf(mine)
  const own = subjects.filter((s) => teachersOf(s.id).includes(t.id))
  const state = (d, s) => (mine.some((x) => x.day === d && x.slot === s) ? (t.unavailable.includes(slotKey(d, s)) ? ['Conflit', 'bg-amber-400'] : ['Séance', 'bg-red-400']) : t.unavailable.includes(slotKey(d, s)) ? ['Indisponible', 'bg-slate-300'] : ['Disponible', 'bg-green-300'])
  return (
    <Modal size="lg" title={t.name} subtitle={[t.grade, t.department].filter(Boolean).join(' · ') || 'Enseignant'} onClose={onClose} footer={!canEdit ? <button type="button" className="btn-primary" onClick={onClose}>Terminé</button> : <Link to={`/emplois-du-temps?enseignant=${t.id}`} className="btn-primary">Voir son emploi du temps</Link>}>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-5">
          <ul className="space-y-2"><li className="flex items-center gap-2.5"><Mail size={15} className="text-slate-500" /><span className="break-all">{t.email || '—'}</span></li><li className="flex items-center gap-2.5"><Phone size={15} className="text-slate-500" />{t.phone || '—'}</li></ul>
          <div><div className="mb-1.5 flex justify-between text-sm"><span className="text-muted">Charge hebdomadaire</span><span><strong>{fmt(h)} h</strong>{t.maxHours > 0 && ` / ${fmt(t.maxHours)} h`}</span></div>{t.maxHours > 0 && <Meter value={h} max={t.maxHours} over={h > t.maxHours} label="Charge hebdomadaire" />}</div>
          <div><h3 className="mb-2 text-sm text-muted">Matières enseignées</h3>{own.length ? <ul className="flex flex-wrap gap-1.5">{own.map((s) => <li key={s.id}><Badge tone="blue">{s.name}{s.level && ` · ${s.level}`}</Badge></li>)}</ul> : <p>Aucune matière attribuée</p>}</div>
        </div>
        <div>
          <h3 className="mb-2 text-sm text-muted">Disponibilités de la semaine. Cliquez pour modifier.</h3>
          <div className="grid grid-cols-[1.75rem_repeat(6,minmax(0,1fr))] gap-1 text-center text-sm">
            <span />{DAYS.map((d) => <span key={d} className="text-muted">{d.slice(0, 3)}</span>)}
            {SLOTS.map((s) => <div key={s.id} className="contents"><span className="self-center text-left text-muted">{s.id}</span>{DAYS.map((d, i) => { const [l, c] = state(i, s.id); return <button key={d} type="button" onClick={() => toggle(slotKey(i, s.id))} aria-label={`${d} ${s.id} : ${l}`} title={`${d} ${s.id} : ${l}`} className={`h-8 rounded hover:opacity-75 pointer-coarse:h-10 ${c}`} /> })}</div>)}
          </div>
          <ul className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">{[['Disponible', 'bg-green-300'], ['Séance', 'bg-red-400'], ['Indisponible', 'bg-slate-300'], ['Conflit', 'bg-amber-400']].map(([l, c]) => <li key={l} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-sm ${c}`} />{l}</li>)}</ul>
        </div>
      </div>
    </Modal>
  )
}
