import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useActionParam } from '../../hooks/useActionParam'
import { normalize, plural } from '../../utils/scheduling'
import ConfirmDialog from './ConfirmDialog'
import DataTable from './DataTable'
import EntityFormModal from './EntityFormModal'
import Modal from './Modal'
import SearchBar from './SearchBar'
import { useToast } from './Toast'

/**
 * Page de gestion CRUD commune : recherche, filtres, tableau, formulaire, suppression confirmée.
 * protect(row, nbSéances) : renvoie la raison qui interdit la suppression, sinon null.
 * filters : [{ key, label, options, test(row, value) }]
 */
export default function ResourcePage({ collection, one, feminine, columns, fields, blank, searchText, filters, onOpen, unique = 'name', extraActions, summary, protect }) {
  const data = useData()
  const toast = useToast()
  const rows = data[collection]
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [values, setValues] = useState({})
  const [editing, setEditing] = useState(null)
  const [showFilters, setShowFilters] = useState(false) // téléphone uniquement
  const [deleting, setDeleting] = useState(null)
  const e = feminine ? 'e' : ''

  useEffect(() => { if (params.has('q')) setQ(params.get('q')) }, [params])
  useActionParam('nouveau', () => setEditing(blank))

  const search = (v) => { setQ(v); if (params.has('q')) setParams({}, { replace: true }) }
  const clear = () => { search(''); setValues({}) }
  const active = Object.values(values).filter(Boolean).length
  const filtering = q || Object.values(values).some(Boolean)
  const shown = rows.filter((r) => normalize(searchText(r)).includes(normalize(q.trim())) && filters.every((f) => !values[f.key] || f.test(r, values[f.key])))
  const used = deleting ? data.usage(collection, deleting.id) : 0
  const locked = deleting && protect?.(deleting, used)

  const formFields = fields.map((f) => (f.name !== unique ? f : {
    ...f, rules: { validate: (v) => {
      if (!String(v).trim()) return 'Ce champ est obligatoire'
      return !rows.some((r) => r.id !== editing?.id && normalize(r[unique]) === normalize(v.trim())) || 'Cette valeur est déjà utilisée'
    } },
  }))

  return (
    <div className="space-y-4">
      {summary && <p className="text-muted">{summary}</p>}
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <SearchBar value={q} onChange={search} placeholder={`Rechercher un${e} ${one}`} className="min-w-0 flex-1 sm:w-72 sm:flex-none" />
          <button type="button" className={`btn-outline sm:hidden ${active ? 'border-secondary! text-secondary!' : ''}`} aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={16} />Filtres{active > 0 && ` (${active})`}</button>
          {filters.map((f) => (
            <select key={f.key} aria-label={f.label} value={values[f.key] ?? ''} onChange={(ev) => setValues({ ...values, [f.key]: ev.target.value })} className={`field sm:block sm:w-auto sm:max-w-56 ${showFilters ? '' : 'max-sm:hidden'}`}>
              <option value="">{f.label} : tous</option>
              {f.options.map((o) => (typeof o === 'object' ? <option key={o.value} value={o.value}>{o.label}</option> : <option key={o}>{o}</option>))}
            </select>
          ))}
          {filtering && <button type="button" className="btn text-secondary hover:bg-violet-50" onClick={clear}>Réinitialiser</button>}
        </div>
        <DataTable
          caption={`Liste : ${one}`} columns={columns} rows={shown} onRowClick={onOpen ?? setEditing}
          empty={filtering
            ? { title: 'Aucun résultat', text: 'Modifiez la recherche ou les filtres.', action: <button type="button" className="btn-outline" onClick={clear}>Réinitialiser les filtres</button> }
            : { title: `Aucun${e} ${one} pour le moment`, action: <button type="button" className="btn-primary" onClick={() => setEditing(blank)}><Plus size={16} />Ajouter</button> }}
          actions={(r) => <>
            {extraActions?.(r)}
            <button type="button" className="btn-icon" aria-label={`Modifier ${r.name}`} title="Modifier" onClick={() => setEditing(r)}><Pencil size={16} /></button>
            <button type="button" className="btn-icon hover:!text-danger" aria-label={`Supprimer ${r.name}`} title="Supprimer" onClick={() => setDeleting(r)}><Trash2 size={16} /></button>
          </>}
        />
      </section>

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
          message={used ? <>Cette action supprimera aussi <strong>{plural(used, 'séance liée', 'séances liées')}</strong> dans les emplois du temps. Elle est irréversible.</> : 'Aucune séance ne dépend de cet élément. Cette action est irréversible.'}
          onConfirm={() => { data.remove(collection, deleting); toast(`« ${deleting.name} » supprimé${e}`) }}
        />
      )}
    </div>
  )
}
