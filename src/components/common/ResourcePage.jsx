import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pencil, Plus, SearchX, Trash2 } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useActionParam } from '../../hooks/useActionParam'
import { useSessionState } from '../../hooks/useSessionState'
import { matches, normalize, plural } from '../../utils/scheduling'
import ConfirmDialog from './ConfirmDialog'
import DataTable from './DataTable'
import EntityFormModal from './EntityFormModal'
import { FilterButton, FilterChips, FilterSheet, LabeledSelect } from './Filters'
import Modal from './Modal'
import SearchBar from './SearchBar'
import { useToast } from './Toast'

/**
 * Page de gestion CRUD commune : recherche, filtres, tableau, formulaire, suppression confirmée.
 * protect(row, nbSéances) : renvoie la raison qui interdit la suppression, sinon null.
 * summary : texte, ou fonction (lignes affichées) => contenu.
 * renderList : remplace le tableau ; reçoit { rows, actions, edit, create(valeurs) }.
 * filters : [{ key, label, options, test(row, value) }]
 */
export default function ResourcePage({ collection, one, feminine, columns, fields, blank, searchText, filters, onOpen, unique = 'name', extraActions, summary, protect, renderList }) {
  const data = useData()
  const toast = useToast()
  const rows = data[collection]
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useSessionState(`${collection}:q`, '')
  // Un filtre mémorisé dont l'option n'existe plus est ignoré
  const known = (saved) => Object.fromEntries(filters.map((f) => [f.key, f.options.some((o) => String(o?.value ?? o) === saved[f.key]) ? saved[f.key] : '']))
  const [values, setValues] = useSessionState(`${collection}:filtres`, {}, known)
  const [editing, setEditing] = useState(null)
  const [showFilters, setShowFilters] = useState(false) // panneau du téléphone
  const [deleting, setDeleting] = useState(null)
  const e = feminine ? 'e' : ''

  useEffect(() => { if (params.has('q')) { setQ(params.get('q')); setValues({}) } }, [params]) // eslint-disable-line react-hooks/exhaustive-deps
  useActionParam('nouveau', () => setEditing(blank))

  const search = (v) => { setQ(v); if (params.has('q')) setParams({}, { replace: true }) }
  const clear = () => { search(''); setValues({}) }
  const active = Object.values(values).filter(Boolean).length
  const filtering = q.trim() || Object.values(values).some(Boolean)
  const shown = rows.filter((r) => matches(searchText(r), q) && filters.every((f) => !values[f.key] || f.test(r, values[f.key])))
  const options = (f) => <><option value="">{f.label} : tous</option>{f.options.map((o) => (typeof o === 'object' ? <option key={o.value} value={o.value}>{o.label}</option> : <option key={o}>{o}</option>))}</>
  const optionLabel = (f) => f.options.find((o) => o?.value === values[f.key])?.label ?? values[f.key]
  const used = deleting ? data.usage(collection, deleting.id) : 0
  const linked = deleting && collection === 'subjects' ? data.homework.filter((h) => h.subjectId === deleting.id).length : 0
  const locked = deleting && protect?.(deleting, used)

  const actions = (r) => (
    <>
      {extraActions?.(r)}
      <button type="button" className="btn-icon" aria-label={`Modifier ${r.name}`} title="Modifier" onClick={() => setEditing(r)}><Pencil size={16} /></button>
      <button type="button" className="btn-icon hover:!text-danger" aria-label={`Supprimer ${r.name}`} title="Supprimer" onClick={() => setDeleting(r)}><Trash2 size={16} /></button>
    </>
  )

  const formFields = fields.map((f) => (f.name !== unique ? f : {
    ...f, rules: { validate: (v) => {
      if (!String(v).trim()) return 'Ce champ est obligatoire'
      return !rows.some((r) => r.id !== editing?.id && normalize(r[unique]) === normalize(v.trim())) || 'Cette valeur est déjà utilisée'
    } },
  }))

  return (
    <div className="space-y-4">
      {typeof summary === 'function' ? summary(shown) : summary && <p className="text-muted">{summary}</p>}
      <section className="panel overflow-hidden">
        <div className="space-y-3 border-b border-line p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchBar value={q} onChange={search} placeholder="Rechercher…" label={`Rechercher un${e} ${one}`} className="min-w-0 flex-1 sm:max-w-80" />
            {filters.length > 0 && <FilterButton active={active} onClick={() => setShowFilters(true)} className="sm:hidden" />}
            {filters.map((f) => <select key={f.key} aria-label={f.label} value={values[f.key] ?? ''} onChange={(ev) => setValues({ ...values, [f.key]: ev.target.value })} className={`field w-auto! max-w-56 max-sm:hidden ${values[f.key] ? 'border-secondary bg-accent-50 font-medium' : ''}`}>{options(f)}</select>)}
          </div>
          <FilterChips onReset={clear} items={filters.filter((f) => values[f.key]).map((f) => ({ key: f.key, label: optionLabel(f), remove: () => setValues({ ...values, [f.key]: '' }) }))} />
        </div>
        {renderList && shown.length > 0 ? renderList({ rows: shown, actions, edit: setEditing, create: (v) => setEditing({ ...blank, ...v }) }) : <DataTable
          caption={`Liste : ${one}`} resetKey={`${q}|${JSON.stringify(values)}`} columns={columns} rows={shown} onRowClick={onOpen ?? setEditing}
          empty={filtering
            ? { title: 'Aucun résultat', icon: SearchX, text: q.trim() ? `Rien ne correspond à « ${q.trim()} ». Vérifiez l'orthographe ou retirez des filtres.` : 'Aucun élément avec ces filtres.', action: <button type="button" className="btn-outline" onClick={clear}>Réinitialiser les filtres</button> }
            : { title: `Aucun${e} ${one} pour le moment`, text: 'Commencez par en ajouter.', action: <button type="button" className="btn-primary" onClick={() => setEditing(blank)}><Plus size={16} />Ajouter</button> }}
          actions={actions}
        />}
      </section>

      {showFilters && (
        <FilterSheet result={`Voir ${plural(shown.length, 'résultat')}`} canReset={!!filtering} onReset={clear} onClose={() => setShowFilters(false)}>
          {filters.map((f) => <LabeledSelect key={f.key} label={f.label} value={values[f.key] ?? ''} onChange={(ev) => setValues({ ...values, [f.key]: ev.target.value })}>{options(f)}</LabeledSelect>)}
        </FilterSheet>
      )}
      {editing && (
        <EntityFormModal
          title={editing.id ? `Modifier : ${editing.name}` : `Ajouter un${e} ${one}`} fields={formFields} defaults={editing} onClose={() => setEditing(null)}
          onSubmit={(v) => { data.save(collection, { ...editing, ...v }); setEditing(null); toast(`« ${v.name} » enregistré${e}`) }}
        />
      )}
      {locked && <Modal size="sm" title={`Suppression impossible : ${deleting.name}`} onClose={() => setDeleting(null)} footer={<button type="button" className="btn-primary" onClick={() => setDeleting(null)}>J'ai compris</button>}><p className="text-slate-600">{locked}</p></Modal>}
      {deleting && !locked && (
        <ConfirmDialog
          title={`Supprimer « ${deleting.name} » ?`} onClose={() => setDeleting(null)}
          message={linked ? <>Cette action supprimera aussi {used > 0 && <><strong>{plural(used, 'séance')}</strong> et </>}<strong>{plural(linked, 'devoir')}</strong>. Elle est irréversible.</> : used ? <>Cette action supprimera aussi <strong>{plural(used, 'séance liée', 'séances liées')}</strong> dans les emplois du temps. Elle est irréversible.</> : 'Aucune séance ne dépend de cet élément. Cette action est irréversible.'}
          onConfirm={() => { data.remove(collection, deleting); toast(`« ${deleting.name} » supprimé${e}`) }}
        />
      )}
    </div>
  )
}
