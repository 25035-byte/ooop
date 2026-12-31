import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarDays, ClipboardList, Plus, SearchX } from 'lucide-react'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { FilterButton, FilterChips, FilterSheet, LabeledSelect } from '../components/common/Filters'
import SearchBar from '../components/common/SearchBar'
import { useToast } from '../components/common/Toast'
import { EmptyState, Segmented } from '../components/common/ui'
import WeekNav from '../components/common/WeekNav'
import HomeworkCalendar from '../components/homework/HomeworkCalendar'
import HomeworkForm from '../components/homework/HomeworkForm'
import HomeworkItem from '../components/homework/HomeworkItem'
import { HOMEWORK_TYPES, STATES, dueDate, dueText, homeworkWeek, isLate, isUpcoming, longDate, stateOf, todayKey } from '../components/homework/homework'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { SPECIALTIES } from '../data/mockData'
import { useSessionState } from '../hooks/useSessionState'
import { matches, plural } from '../utils/scheduling'

const VIEWS = [['venir', 'À venir'], ['retard', 'En retard'], ['semaine', 'Semaine'], ['calendrier', 'Calendrier'], ['tous', 'Tous']]
const EMPTY = {
  venir: ['Aucun devoir à venir', 'Les devoirs à remettre à partir d’aujourd’hui apparaîtront ici.'],
  retard: ['Aucun devoir en retard', 'Tout ce qui devait être remis est terminé.'],
  semaine: ['Aucun devoir cette semaine', 'Choisissez une autre semaine ou ajoutez un devoir.'],
  tous: ['Aucun devoir pour le moment', 'Commencez par en ajouter un.'],
}
const known = (v) => VIEWS.some(([k]) => k === v)

/** Devoirs : à venir, en retard, par semaine, en calendrier ou tous. */
export default function Homework() {
  const { user } = useAuth()
  const { homework, week, year, subjects, S, canHomework, removeHomework } = useData()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useSessionState('devoirs:vue', 'venir', (v) => (known(v) ? v : 'venir'))
  const [subjectId, setSubjectId] = useSessionState('devoirs:matiere', '', (v) => (S[v] ? v : ''))
  const [specialty, setSpecialty] = useSessionState('devoirs:specialite', '')
  const [type, setType] = useSessionState('devoirs:type', '')
  const [status, setStatus] = useSessionState('devoirs:statut', '', (v) => (STATES[v] ? v : ''))
  const [day, setDay] = useSessionState('devoirs:jour', todayKey())
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [sheet, setSheet] = useState(false) // filtres sur téléphone
  const [deleting, setDeleting] = useState(null)
  const clear = () => { setQ(''); setSubjectId(''); setSpecialty(''); setType(''); setStatus('') }

  // ?action=nouveau&matiere=id ouvre le formulaire ; ?vue= et ?q= choisissent la liste
  useEffect(() => {
    if (![...params.keys()].length) return
    if (params.get('action') === 'nouveau') setEditing({ subjectId: params.get('matiere') ?? subjectId, ...(view === 'calendrier' && day >= todayKey() && { due: day }) })
    if (known(params.get('vue'))) { clear(); setView(params.get('vue')) }
    if (params.has('q')) { clear(); setView('tous'); setQ(params.get('q')) }
    setParams({}, { replace: true })
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps

  // Un jour choisi une autre année ramène au début de l'année affichée
  const inYear = day >= `${year.slice(0, 4)}-09-01` && day < `${year.slice(5)}-09-01`
  const picked = inYear ? day : `${year.slice(0, 4)}-09-01`
  const inView = { venir: isUpcoming, retard: isLate, semaine: (h) => homeworkWeek(h) === week.key, calendrier: () => true, tous: () => true }
  const count = (v) => homework.filter(inView[v]).length
  const filtering = !!(q.trim() || subjectId || specialty || type || status)
  const kept = homework.filter((h) => (!subjectId || h.subjectId === subjectId) && (!specialty || h.specialties.includes(specialty)) && (!type || h.type === type) && (!status || stateOf(h) === status) && matches(`${h.title} ${h.description} ${h.type} ${S[h.subjectId].name} ${S[h.subjectId].code}`, q))
  const shown = kept.filter((h) => (view === 'calendrier' ? h.due === picked : inView[view](h)))
  // Le plus récent retard d'abord ; ailleurs, l'ordre des dates
  const days = [...new Set(shown.map((h) => h.due))]
  if (view === 'retard') days.reverse()
  const used = new Set(homework.map((h) => h.subjectId))
  const choices = subjects.filter((s) => used.has(s.id) || canHomework(s.id)).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const openMonth = (m) => { const first = kept.find((h) => h.due.startsWith(m)); setDay(todayKey().startsWith(m) ? todayKey() : first?.due ?? `${m}-01`) }
  const add = <button type="button" className="btn-primary" onClick={() => setEditing({ subjectId, ...(view === 'calendrier' && picked >= todayKey() && { due: picked }) })}><Plus size={16} />Ajouter un devoir</button>
  const filters = [
    ['Matière', 'toutes', subjectId, setSubjectId, choices.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` }))],
    ...(user.role === 'etudiant' ? [] : [['Spécialité', 'toutes', specialty, setSpecialty, SPECIALTIES.map((s) => ({ value: s.code, label: s.code }))]]),
    ['Type', 'tous', type, setType, HOMEWORK_TYPES.map((t) => ({ value: t, label: t }))],
    ['Statut', 'tous', status, setStatus, Object.entries(STATES).map(([value, s]) => ({ value, label: s.label }))],
  ]
  const active = filters.filter(([, , v]) => v)
  const options = (label, all, list) => <><option value="">{label} : {all}</option>{list.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</>

  return (
    <div className="space-y-4">
      <Segmented label="Devoirs affichés" value={view} onChange={setView} options={VIEWS.map(([value, label]) => ({
        value, label: value === 'calendrier' ? <><CalendarDays size={17} /><span className="max-sm:sr-only">{label}</span></> : value === 'tous' || !count(value) ? label : `${label} (${count(value)})`,
      }))} />
      {view === 'semaine' && <WeekNav />}
      <section className={`panel overflow-hidden ${view === 'calendrier' ? 'max-[345px]:-mx-3 max-[345px]:rounded-none max-[345px]:border-x-0' : ''}`} aria-label="Liste des devoirs">
        <div className="space-y-3 border-b border-line p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchBar value={q} onChange={setQ} placeholder="Rechercher…" label="Rechercher un devoir" className="min-w-0 flex-1 sm:min-w-52 sm:max-w-80" />
            <FilterButton active={active.length} onClick={() => setSheet(true)} className="sm:hidden" />
            {filters.map(([label, all, value, set, list]) => <select key={label} aria-label={label} value={value} onChange={(e) => set(e.target.value)} className={`field w-auto! max-w-56 max-sm:hidden ${value ? 'border-secondary bg-accent-50 font-medium' : ''}`}>{options(label, all, list)}</select>)}
          </div>
          <FilterChips onReset={clear} items={active.map(([label, , value, set, list]) => ({ key: label, label: list.find((o) => o.value === value)?.label ?? label, remove: () => set('') }))} />
        </div>
        {view === 'calendrier' && <HomeworkCalendar list={kept} month={picked.slice(0, 7)} day={picked} onMonth={openMonth} onDay={setDay} />}
        {!shown.length && (view === 'calendrier'
          ? <div className="flex flex-wrap items-center gap-3 px-4 py-4"><p className="mr-auto"><strong className="font-semibold">{longDate(picked)}</strong><span className="block text-muted">Aucun devoir ce jour</span></p>{add}</div>
          : filtering
            ? <EmptyState icon={SearchX} title="Aucun résultat" text="Aucun devoir ne correspond à ces filtres." action={<button type="button" className="btn-outline" onClick={clear}>Réinitialiser les filtres</button>} />
            : <EmptyState icon={ClipboardList} title={EMPTY[view][0]} text={EMPTY[view][1]} action={add} />)}
        {days.map((due) => {
          const list = shown.filter((h) => h.due === due)
          return (
            <section key={due} aria-label={dueDate(list[0])} className="border-b border-line last:border-b-0">
              <h2 className="flex flex-wrap items-baseline gap-x-3 bg-slate-50 px-4 py-2 font-semibold">{dueDate(list[0])}<span className="text-sm font-normal text-muted">{dueText(list[0])} · {plural(list.length, 'devoir')}</span></h2>
              <ul className="divide-y divide-line">{list.map((h) => <HomeworkItem key={h.id} h={h} onEdit={setEditing} onDelete={setDeleting} />)}</ul>
            </section>
          )
        })}
      </section>
      {sheet && <FilterSheet result={`Voir ${plural(shown.length, 'devoir')}`} canReset={filtering} onReset={clear} onClose={() => setSheet(false)}>{filters.map(([label, all, value, set, list]) => <LabeledSelect key={label} label={label} value={value} onChange={(e) => set(e.target.value)}>{options(label, all, list)}</LabeledSelect>)}</FilterSheet>}
      {editing && <HomeworkForm item={editing} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDialog title="Supprimer ce devoir ?" onClose={() => setDeleting(null)} message={<><strong>{deleting.title}</strong> ({S[deleting.subjectId]?.name}), {dueDate(deleting).toLowerCase()}. {deleting.personal ? '' : 'Il disparaîtra pour tout le monde. '}Cette action est irréversible.</>} onConfirm={() => { removeHomework(deleting); toast('Devoir supprimé') }} />}
    </div>
  )
}
