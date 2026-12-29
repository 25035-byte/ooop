import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, Pencil, Plus, SearchX, Trash2 } from 'lucide-react'
import ConfirmDialog from '../components/common/ConfirmDialog'
import SearchBar from '../components/common/SearchBar'
import { useToast } from '../components/common/Toast'
import { Badge, EmptyState, Segmented } from '../components/common/ui'
import WeekNav from '../components/common/WeekNav'
import HomeworkForm from '../components/homework/HomeworkForm'
import { HOMEWORK_STATUS, dueDate, dueText, homeworkWeek, isLate, isUpcoming } from '../components/homework/homework'
import { useData } from '../context/DataContext'
import { useSessionState } from '../hooks/useSessionState'
import { groupText, matches, plural } from '../utils/scheduling'

const VIEWS = ['venir', 'retard', 'semaine', 'tous']
const EMPTY = {
  venir: ['Aucun devoir à venir', 'Les devoirs à remettre à partir d’aujourd’hui apparaîtront ici.'],
  retard: ['Aucun devoir en retard', 'Tout ce qui devait être remis est terminé.'],
  semaine: ['Aucun devoir cette semaine', 'Choisissez une autre semaine ou ajoutez un devoir.'],
  tous: ['Aucun devoir pour le moment', 'Commencez par en ajouter un.'],
}

/** Devoirs par matière : à venir, en retard, par semaine ou tous. */
export default function Homework() {
  const { homework, week, subjects, S, G, canHomework, saveHomework, removeHomework } = useData()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useSessionState('devoirs:vue', 'venir', (v) => (VIEWS.includes(v) ? v : 'venir'))
  const [subjectId, setSubjectId] = useSessionState('devoirs:matiere', '', (v) => (S[v] ? v : ''))
  const [status, setStatus] = useSessionState('devoirs:statut', '')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  // ?action=nouveau&matiere=id ouvre le formulaire ; ?vue=semaine et ?q= choisissent la liste
  useEffect(() => {
    if (![...params.keys()].length) return
    if (params.get('action') === 'nouveau') setEditing({ subjectId: params.get('matiere') ?? subjectId })
    if (VIEWS.includes(params.get('vue'))) { setView(params.get('vue')); setSubjectId(''); setStatus('') }
    if (params.has('q')) { setView('tous'); setSubjectId(''); setStatus(''); setQ(params.get('q')) }
    setParams({}, { replace: true })
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps

  const inView = { venir: isUpcoming, retard: isLate, semaine: (h) => homeworkWeek(h) === week.key, tous: () => true }
  const count = (v) => homework.filter(inView[v]).length
  const filtering = q.trim() || subjectId || status
  const shown = homework.filter((h) => inView[view](h) && (!subjectId || h.subjectId === subjectId) && (!status || h.status === status) && matches(`${h.title} ${h.description} ${S[h.subjectId]?.name} ${S[h.subjectId]?.code}`, q))
  const days = [...new Set(shown.map((h) => h.due))]
  const mine = subjects.filter((s) => canHomework(s.id)).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const clear = () => { setQ(''); setSubjectId(''); setStatus('') }
  const add = <button type="button" className="btn-primary" onClick={() => setEditing({ subjectId })}><Plus size={16} />Nouveau devoir</button>
  const filter = (label, value, set, options) => <select aria-label={label} value={value} onChange={(e) => set(e.target.value)} className={`field sm:w-auto! sm:max-w-64 ${value ? 'border-secondary bg-violet-50 font-medium' : ''}`}><option value="">{label} : {label === 'Matière' ? 'toutes' : 'tous'}</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>

  return (
    <div className="space-y-4">
      <Segmented label="Devoirs affichés" value={view} onChange={setView} options={[['venir', 'À venir'], ['retard', 'En retard'], ['semaine', 'Par semaine'], ['tous', 'Tous']].map(([value, label]) => ({ value, label: `${label} (${count(value)})` }))} />
      {view === 'semaine' && <WeekNav />}
      <section className="panel overflow-hidden" aria-label="Liste des devoirs">
        <div className="grid grid-cols-2 gap-2.5 border-b border-line p-3 sm:flex sm:flex-wrap sm:p-4">
          <SearchBar value={q} onChange={setQ} placeholder="Rechercher…" label="Rechercher un devoir" className="col-span-2 min-w-0 flex-1 sm:max-w-80" />
          {filter('Matière', subjectId, setSubjectId, mine.map((s) => ({ value: s.id, label: s.name })))}
          {filter('Statut', status, setStatus, HOMEWORK_STATUS)}
        </div>
        {!shown.length && (filtering
          ? <EmptyState icon={SearchX} title="Aucun résultat" text="Aucun devoir ne correspond à ces filtres." action={<button type="button" className="btn-outline" onClick={clear}>Réinitialiser les filtres</button>} />
          : <EmptyState icon={ClipboardList} title={EMPTY[view][0]} text={EMPTY[view][1]} action={add} />)}
        {days.map((due) => {
          const list = shown.filter((h) => h.due === due)
          return (
            <section key={due} aria-label={dueDate(list[0])} className="border-b border-line last:border-b-0">
              <h2 className="flex flex-wrap items-baseline gap-x-3 bg-slate-50 px-4 py-2 font-semibold">{dueDate(list[0])}<span className="text-sm font-normal text-muted">{dueText(list[0])} · {plural(list.length, 'devoir')}</span></h2>
              <ul className="divide-y divide-line">
                {list.map((h) => (
                  <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-start">
                    <div className="min-w-0 wrap-break-word">
                      <h3 className="text-[17px] font-semibold leading-snug">{h.title}</h3>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1"><Badge tone="blue">{S[h.subjectId]?.code}</Badge><span className="text-slate-700">{S[h.subjectId]?.name}</span><span className="text-sm text-muted">{h.groupIds.length ? groupText(h, G) : 'Tous les groupes'}</span>{isLate(h) && <Badge tone="red">En retard</Badge>}</p>
                      {h.description && <p className="mt-1.5 max-w-3xl whitespace-pre-wrap text-slate-700">{h.description}</p>}
                    </div>
                    <select aria-label={`Statut de ${h.title}`} value={h.status} onChange={(e) => { saveHomework({ ...h, status: e.target.value }); toast(`« ${h.title} » : ${HOMEWORK_STATUS.find((s) => s.value === e.target.value).label.toLowerCase()}`) }} className={`field w-36! font-medium max-sm:row-start-2 ${h.status === 'done' ? 'border-green-300! bg-green-50! text-green-800!' : h.status === 'doing' ? 'border-violet-300! bg-violet-50! text-violet-800!' : ''}`}>{HOMEWORK_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
                    <div className="-mr-2 flex max-sm:row-start-1 max-sm:col-start-2">
                      <button type="button" className="btn-icon" aria-label={`Modifier ${h.title}`} title="Modifier" onClick={() => setEditing(h)}><Pencil size={16} /></button>
                      <button type="button" className="btn-icon hover:!text-danger" aria-label={`Supprimer ${h.title}`} title="Supprimer" onClick={() => setDeleting(h)}><Trash2 size={16} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </section>
      {editing && <HomeworkForm item={editing} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDialog title="Supprimer ce devoir ?" onClose={() => setDeleting(null)} message={<><strong>{deleting.title}</strong> ({S[deleting.subjectId]?.name}), à remettre le {dueDate(deleting).toLowerCase()}. Cette action est irréversible.</>} onConfirm={() => { removeHomework(deleting); toast('Devoir supprimé') }} />}
    </div>
  )
}
