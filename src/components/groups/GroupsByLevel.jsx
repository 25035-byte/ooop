import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { LEVELS } from '../../data/mockData'
import { isCommon, specialtyText } from '../subjects/fields'
import AddSubjectModal from './AddSubjectModal'
import { plural } from '../../utils/scheduling'

const byName = (a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true })

/** Premier nom libre du niveau : L2-G1, L2-G2… */
const nextName = (level, groups) => {
  let n = 1
  while (groups.some((g) => g.name.toUpperCase() === `${level}-G${n}`)) n++
  return `${level}-G${n}`
}

function SubjectList({ title, empty, items, all, onAdd }) {
  // Matières regroupées par spécialités : « DSI, IDS, DWM » ; une seule partie sans nom pour le tronc commun
  const parts = [...new Set(items.map((x) => specialtyText(x.s)))].sort()
  return (
    <section aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <button type="button" className="btn -mr-2 px-2! text-secondary hover:bg-accent-100" aria-label={`Matière : ajouter, ${title.toLowerCase()}, ${all[0]?.level}`} onClick={onAdd}><Plus size={16} />Matière</button>
      </div>
      {!items.length && <p className="text-sm text-muted">{empty}</p>}
      {parts.map((track) => {
        const list = items.filter((x) => specialtyText(x.s) === track), common = isCommon(list[0].s)
        return (
          <div key={track} className="mt-1.5">
            {!common && <h4 className="mb-1 text-sm text-muted">{track}</h4>}
            <ul className="flex flex-wrap gap-2">
              {list.map(({ s, in: groups }) => (
                <li key={s.id}><Link to={`/matieres?q=${encodeURIComponent(s.code)}`} className={`inline-flex min-h-8 flex-wrap items-center gap-x-1.5 rounded-lg px-2.5 py-1 text-sm pointer-coarse:min-h-11 ${common ? 'bg-accent-50 hover:bg-accent-100' : 'bg-green-50 hover:bg-green-100'}`}>
                  <span className="font-medium">{s.name}</span>{groups.length > 0 && groups.length < all.length && <span className="text-muted">({groups.map((g) => g.name.replace(`${g.level}-`, '')).join(', ')})</span>}
                </Link></li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

/** Groupes de tronc commun rangés par niveau, avec les matières communes et celles de spécialité. */
export default function GroupsByLevel({ rows, groups, subjects, actions, edit, create, details }) {
  const [adding, setAdding] = useState(null)
  return (
    <div className="divide-y divide-line">
      {LEVELS.filter((l) => rows.some((g) => g.level === l)).map((level) => {
        const shown = rows.filter((g) => g.level === level).sort(byName)
        const all = groups.filter((g) => g.level === level).sort(byName)
        // Matières du niveau ; les groupes sont précisés quand elles ne concernent pas tout le niveau
        const linked = subjects.filter((s) => s.level === level).map((s) => ({ s, in: all.filter((g) => s.groupIds.includes(g.id)) })).sort((a, b) => byName(a.s, b.s))
        return (
          <section key={level} aria-label={`Niveau ${level}`}>
            <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-slate-50 px-4 py-2.5">
              <h2 className="text-[17px] font-bold">{level} <span className="font-semibold text-secondary">– Tronc commun</span></h2>
              <p className="text-sm text-muted">{plural(shown.length, 'groupe')}{shown.some((g) => g.students > 0) && ` · ${plural(shown.reduce((n, g) => n + Number(g.students), 0), 'étudiant')}`}</p>
              <button type="button" className="btn -mr-2 ml-auto px-2! text-secondary hover:bg-accent-100" aria-label={`Groupe : ajouter en ${level}`} onClick={() => create({ level, name: nextName(level, groups) })}><Plus size={16} />Groupe</button>
            </header>
            <ul className="divide-y divide-line px-4">
              {shown.map((g) => (
                <li key={g.id} className="flex items-center gap-2 py-1.5">
                  <button type="button" className="grid min-h-11 min-w-0 flex-1 content-center text-left hover:text-secondary sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:items-center sm:gap-4" title="Modifier" onClick={() => edit(g)}>
                    <span className="font-semibold">{g.name}</span><span className="text-sm text-muted">{details(g)}</span>
                  </button>
                  <span className="-mr-2 flex shrink-0">{actions(g)}</span>
                </li>
              ))}
            </ul>
            <div className="grid gap-4 border-t border-line px-4 py-3 lg:grid-cols-2 lg:gap-6">
              <SubjectList title="Matières du tronc commun" empty="Aucune matière commune à ce niveau." items={linked.filter((x) => isCommon(x.s))} all={all} onAdd={() => setAdding({ level, common: true })} />
              <SubjectList title="Matières de spécialité" empty="Aucune matière de spécialité à ce niveau." items={linked.filter((x) => !isCommon(x.s))} all={all} onAdd={() => setAdding({ level, common: false })} />
            </div>
          </section>
        )
      })}
      {adding && <AddSubjectModal {...adding} onClose={() => setAdding(null)} />}
    </div>
  )
}
