import { Link } from 'react-router-dom'
import { useData } from '../../context/DataContext'
import { fmtH, slotLabel, subjectHours } from '../../utils/scheduling'
import Modal from '../common/Modal'
import { Badge, Meter } from '../common/ui'

export const TypeHours = ({ byType }) => <>{Object.entries(byType).filter(([, h]) => h > 0).map(([t, h]) => `${t}\u00a0${fmtH(h)}`).join(' · ')}</>

/** Reste à planifier, complet ou dépassement. */
export function HoursStatus({ planned, expected }) {
  const left = Math.round((expected - planned) * 60) / 60
  if (left > 0) return <Badge tone="orange">Reste {fmtH(left)}</Badge>
  return left < 0 ? <Badge tone="red">+{fmtH(-left)}</Badge> : <Badge tone="green">Complet</Badge>
}

/** Toutes les heures hebdomadaires d'une matière : total, par type, par groupe et séances. */
export default function SubjectHours({ id, onClose }) {
  const { S, T, G, R, sessions } = useData()
  const s = S[id]
  if (!s) return null
  const h = subjectHours(s, sessions)
  const list = sessions.filter((x) => x.subjectId === id).sort((a, b) => a.day - b.day || a.slot.localeCompare(b.slot, 'fr', { numeric: true }))
  return (
    <Modal title={s.name} subtitle={`${s.code} · ${T[s.teacherId]?.name ?? 'Non attribuée'}`} onClose={onClose}
      footer={<button type="button" className="btn-primary" onClick={onClose}>Fermer</button>}>
      <div className="space-y-6">
        <dl className="grid grid-cols-3 gap-2">
          {Object.entries(h.byType).map(([t, v]) => <div key={t} className="rounded-xl bg-slate-50 px-3 py-2.5"><dt className="text-sm text-muted">{t}</dt><dd className="text-xl font-bold">{fmtH(v)}</dd></div>)}
        </dl>
        <section>
          <h3 className="mb-2 font-semibold">Heures par groupe et par semaine</h3>
          {h.groups.length ? (
            <ul className="space-y-3">
              {h.groups.map((g) => (
                <li key={g.id}>
                  <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-medium">{G[g.id]?.name ?? 'Groupe supprimé'}</span><span className="ml-auto tabular-nums">{fmtH(g.planned)} / {fmtH(g.expected)}</span><HoursStatus {...g} /></div>
                  <Meter value={g.planned} max={g.expected || g.planned} over={g.planned > g.expected} label={`Heures de ${G[g.id]?.name}`} />
                </li>
              ))}
              <li className="flex flex-wrap items-center gap-3 border-t border-line pt-3 font-semibold"><span>Total</span><span className="ml-auto tabular-nums">{fmtH(h.planned)} / {fmtH(h.expected)}</span></li>
            </ul>
          ) : <p className="text-muted">Aucun groupe associé à cette matière.</p>}
        </section>
        <section>
          <h3 className="mb-2 font-semibold">Séances de la semaine</h3>
          {list.length ? (
            <ul className="divide-y divide-line">
              {list.map((x) => (
                <li key={x.id}><Link to={`/emplois-du-temps?seance=${x.id}`} className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-0.5 py-2 hover:text-secondary">
                  <span className="font-medium">{slotLabel(x.day, x.slot)}</span><span className="text-sm text-muted">{G[x.groupId]?.name} · {R[x.roomId]?.name ?? 'Sans salle'}</span><span className="ml-auto"><Badge>{x.type}</Badge></span>
                </Link></li>
              ))}
            </ul>
          ) : <p className="text-muted">Aucune séance planifiée cette année.</p>}
        </section>
      </div>
    </Modal>
  )
}
