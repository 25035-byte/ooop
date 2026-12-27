import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { LEVELS } from '../../data/mockData'
import { plural } from '../../utils/scheduling'

const byName = (a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true })

/** Premier nom libre du niveau : L2-G1, L2-G2… */
const nextName = (level, groups) => {
  let n = 1
  while (groups.some((g) => g.name.toUpperCase() === `${level}-G${n}`)) n++
  return `${level}-G${n}`
}

/** Groupes rangés par niveau. Chaque niveau est un tronc commun : ses groupes ne dépendent d'aucune spécialité. */
export default function GroupsByLevel({ rows, groups, subjects, actions, edit, create, details }) {
  return (
    <div className="divide-y divide-line">
      {LEVELS.filter((l) => rows.some((g) => g.level === l)).map((level) => {
        const shown = rows.filter((g) => g.level === level).sort(byName)
        const all = groups.filter((g) => g.level === level).sort(byName)
        // Matières du niveau ; les groupes sont précisés quand elles ne concernent pas tout le niveau
        const common = subjects.map((s) => ({ s, in: all.filter((g) => s.groupIds.includes(g.id)) })).filter((x) => x.in.length).sort((a, b) => byName(a.s, b.s))
        return (
          <section key={level} aria-label={`Niveau ${level}`}>
            <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-slate-50 px-4 py-2.5">
              <h2 className="text-[17px] font-bold">{level} <span className="font-semibold text-secondary">– Tronc commun</span></h2>
              <p className="text-sm text-muted">{plural(shown.length, 'groupe')} · {plural(shown.reduce((n, g) => n + Number(g.students), 0), 'étudiant')}</p>
              <button type="button" className="btn -mr-2 ml-auto px-2! text-secondary hover:bg-violet-100" aria-label={`Ajouter un groupe en ${level}`} onClick={() => create({ level, name: nextName(level, groups) })}><Plus size={16} />Groupe</button>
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
            <div className="border-t border-line px-4 py-3">
              <h3 className="mb-2 text-sm font-semibold">Matières du tronc commun</h3>
              {common.length ? (
                <ul className="flex flex-wrap gap-2">
                  {common.map(({ s, in: list }) => (
                    <li key={s.id}><Link to={`/matieres?q=${encodeURIComponent(s.code)}`} className="inline-flex min-h-8 flex-wrap items-center gap-x-1.5 rounded-lg bg-violet-50 px-2.5 py-1 text-sm hover:bg-violet-100 pointer-coarse:min-h-11">
                      <span className="font-medium">{s.name}</span>{list.length < all.length && <span className="text-muted">({list.map((g) => g.name.replace(`${level}-`, '')).join(', ')})</span>}
                    </Link></li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted">Aucune matière associée à ce niveau.</p>}
            </div>
          </section>
        )
      })}
    </div>
  )
}
