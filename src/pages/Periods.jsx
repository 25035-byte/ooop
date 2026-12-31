import ResourcePage from '../components/common/ResourcePage'
import { Badge } from '../components/common/ui'
import { useData } from '../context/DataContext'
import { fmt, plural } from '../utils/scheduling'

const minutes = (t) => { const [h, m] = t.split(':'); return +h * 60 + +m }
const duration = (p) => { const n = minutes(p.end) - minutes(p.start), h = Math.floor(n / 60), m = n % 60; return h ? `${h} h${m ? ` ${String(m).padStart(2, '0')}` : ''}` : `${m} min` }
const MOMENTS = ['Matin', 'Après-midi']
const moment = (p) => (p.start < '13:00' ? MOMENTS[0] : MOMENTS[1])

export default function Periods() {
  const { periods, sessions } = useData()
  const count = (p) => sessions.filter((s) => s.slot === p.id).length
  const checkEnd = (end, form) => {
    if (!end) return 'Ce champ est obligatoire'
    if (!form.start || end <= form.start) return "L'heure de fin doit être après le début"
    const clash = periods.find((p) => p.id !== form.id && form.start < p.end && p.start < end)
    return !clash || `Chevauche la plage ${clash.name} (${clash.start}–${clash.end})`
  }
  return (
    <ResourcePage
      collection="periods" one="plage" feminine
      summary="Les plages définies ici sont utilisées par l'emploi du temps et les formulaires."
      searchText={(p) => `${p.name} ${p.start} ${p.end}`}
      filters={[{ key: 'moment', label: 'Moment', options: MOMENTS, test: (p, v) => moment(p) === v }]}
      protect={(p, used) => (used ? `${plural(used, 'séance utilise', 'séances utilisent')} cette plage, toutes années confondues. Déplacez-les ou supprimez-les d'abord.` : periods.length === 1 ? "Il faut garder au moins une plage pour l'emploi du temps." : null)}
      blank={{ name: '', start: '', end: '' }}
      fields={[
        { name: 'name', label: 'Code', required: true, placeholder: 'P6', maxLength: 6, full: true, hint: 'Court, par exemple P6' },
        { name: 'start', label: 'Début', type: 'time', required: true, half: true },
        { name: 'end', label: 'Fin', type: 'time', required: true, half: true, rules: { validate: checkEnd } },
      ]}
      columns={[
        { key: 'name', label: 'Code', render: (p) => <Badge tone="blue">{p.name}</Badge> },
        { key: 'range', brief: true, label: 'Plage horaire', sort: (p) => p.start, render: (p) => <span className="font-medium tabular-nums">{p.start}–{p.end}</span> },
        { key: 'duration', label: 'Durée', sort: (p) => minutes(p.end) - minutes(p.start), render: duration },
        { key: 'moment', label: 'Moment', sort: (p) => p.start, render: moment },
        { key: 'count', label: 'Séances cette année', sort: count, render: (p) => fmt(count(p)) },
      ]}
    />
  )
}
