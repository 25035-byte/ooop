import { useData } from '../../context/DataContext'
import { fmtH, hoursOf, subjectHours } from '../../utils/scheduling'
import WeekNav from '../common/WeekNav'
import { specialtyText } from './fields'
import { SessionMarks } from './Realised'
import Modal from '../common/Modal'
import { Badge, Meter } from '../common/ui'

export const TypeHours = ({ byType }) => <>{Object.entries(byType).filter(([, h]) => h > 0).map(([t, h]) => `${t}\u00a0${fmtH(h)}`).join(' · ')}</>

/** Reste à planifier, complet ou dépassement. */
export function HoursStatus({ planned, expected }) {
  if (expected == null) return null
  const left = Math.round((expected - planned) * 60) / 60
  if (left > 0) return <Badge tone="orange">Reste {fmtH(left)}</Badge>
  return left < 0 ? <Badge tone="red">+{fmtH(-left)}</Badge> : <Badge tone="green">Complet</Badge>
}

/** Toutes les heures hebdomadaires d'une matière : total, par type, par groupe et séances. */
export default function SubjectHours({ id, onClose }) {
  const { S, T, G, weekSessions, yearSessions, week, isRealised, realisedHours, teachersOf } = useData()
  const s = S[id]
  if (!s) return null
  const h = subjectHours(s, weekSessions)
  const list = h.sessions
  const done = list.filter((x) => isRealised(x.id, week.key))
  return (
    <Modal title={s.name} subtitle={`${s.code} · ${s.level || 'Niveau à préciser'} · ${specialtyText(s)} · ${teachersOf(id).map((t) => T[t].name).join(', ') || 'Non attribuée'}`} onClose={onClose}
      footer={<button type="button" className="btn-primary" onClick={onClose}>Fermer</button>}>
      <div className="space-y-6">
        <dl className="grid grid-cols-3 gap-2">
          {Object.entries(h.byType).map(([t, v]) => <div key={t} className="rounded-xl bg-slate-50 px-3 py-2.5"><dt className="text-sm text-muted">{t}</dt><dd className="text-xl font-bold">{fmtH(v)}</dd></div>)}
        </dl>
        <section>
          <div className="mb-3"><WeekNav /></div>
          <h3 className="mb-2 font-semibold">Heures par groupe, cette semaine-là</h3>
          {h.groups.length ? (
            <ul className="space-y-3">
              {h.groups.map((g) => (
                <li key={g.id}>
                  <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-medium">{G[g.id]?.name ?? 'Groupe supprimé'}</span><span className="ml-auto tabular-nums">{fmtH(g.planned)}{g.expected != null && ` / ${fmtH(g.expected)}`}</span><HoursStatus {...g} /></div>
                  <Meter value={g.planned} max={g.expected || g.planned} over={g.expected != null && g.planned > g.expected} label={`Heures de ${G[g.id]?.name}`} />
                </li>
              ))}
              <li className="flex flex-wrap items-center gap-3 border-t border-line pt-3 font-semibold"><span>{h.expected == null ? 'Heures enseignées' : 'Total'}</span><span className="ml-auto tabular-nums">{fmtH(h.planned)}{h.expected != null && ` / ${fmtH(h.expected)}`}</span></li>
            </ul>
          ) : <p className="text-muted">Aucun groupe associé à cette matière.</p>}
        </section>
        <section>
          <h3 className="font-semibold">Séances réalisées</h3>
          <p className="mb-2 text-sm text-muted">{week.markable ? 'Noté par le professeur : 1 s’il a enseigné, 0 sinon.' : 'Semaine à venir : le professeur pourra noter ses séances à partir du lundi.'}</p>
          {list.length ? (
            <>
              <SessionMarks sessions={list} week={week} />
              <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-line pt-3 font-semibold"><span>Cette semaine : {fmtH(hoursOf(done))} / {fmtH(h.planned)}</span><span>Total de l'année : {fmtH(realisedHours(yearSessions.filter((x) => x.subjectId === id)))}</span></p>
            </>
          ) : <p className="text-muted">Aucune séance planifiée cette semaine.</p>}
        </section>
      </div>
    </Modal>
  )
}
