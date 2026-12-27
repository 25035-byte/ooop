import { Plus } from 'lucide-react'
import { LEVELS, TRACKS } from '../../data/mockData'
import { plural } from '../../utils/scheduling'
import { Badge } from '../common/ui'

const total = (list) => list.reduce((n, g) => n + Number(g.students), 0)

/**
 * Groupes rangés par filière puis par niveau.
 * Sans filtre, une filière ou un niveau encore vide reste visible pour pouvoir y ajouter un groupe.
 */
export default function GroupsByTrack({ rows, filtering, actions, edit, create, details }) {
  const tracks = [...new Set([...TRACKS, ...rows.map((g) => g.specialty)])].filter((t) => !filtering || rows.some((g) => g.specialty === t))
  const used = LEVELS.filter((l) => rows.some((g) => g.level === l))
  return (
    <div className="divide-y divide-line">
      {tracks.map((track) => {
        const inTrack = rows.filter((g) => g.specialty === track)
        return (
          <section key={track} aria-label={`Filière ${track}`}>
            <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-slate-50 px-4 py-2.5">
              <h2 className="text-[17px] font-bold">{track}</h2>
              <p className="text-sm text-muted">{plural(inTrack.length, 'groupe')} · {plural(total(inTrack), 'étudiant')}</p>
              <button type="button" className="btn -mr-2 ml-auto px-2! text-secondary hover:bg-violet-100" aria-label={`Ajouter un groupe : ${track}`} onClick={() => create({ specialty: track })}><Plus size={16} />Groupe</button>
            </header>
            <div className="divide-y divide-line">
              {used.filter((l) => !filtering || inTrack.some((g) => g.level === l)).map((level) => {
                const list = inTrack.filter((g) => g.level === level).sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }))
                return (
                  <div key={level} className="grid gap-x-4 px-4 py-2 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
                    <h3 className="pt-1.5 sm:pt-4"><span className="sr-only">Niveau </span><Badge tone="blue">{level}</Badge></h3>
                    {list.length ? (
                      <ul className="min-w-0 divide-y divide-line">
                        {list.map((g) => (
                          <li key={g.id} className="flex items-center gap-2 py-1 sm:py-1.5">
                            <button type="button" className="grid min-h-11 min-w-0 flex-1 content-center text-left hover:text-secondary sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:items-center sm:gap-4" title="Modifier" onClick={() => edit(g)}>
                              <span className="font-semibold">{g.name}</span><span className="text-sm text-muted">{details(g)}</span>
                            </button>
                            <span className="-mr-2 flex shrink-0">{actions(g)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="pb-3 text-sm text-muted sm:pt-3.5">Aucun groupe</p>}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
