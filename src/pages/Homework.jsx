import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarDays, ClipboardList, Plus, SearchX } from 'lucide-react'
import ConfirmDialog from '../components/common/ConfirmDialog'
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
  const filter = (label, value, set, options, wide) => <select aria-label={label} value={value} onChange={(e) => set(e.target.value)} className={`field sm:w-auto! sm:max-w-56 ${wide ? 'max-sm:col-span-2' : ''} ${value ? 'border-secondary bg-violet-50 font-medium' : ''}`}><option value="">{label} : {/[eé]$/.test(label) && label !== 'Type' ? 'toutes' : 'tous'}</option>{options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>

  return (
    <div className="space-y-4">
      <Segmented label="Devoirs affichés" value={view} onChange={setView} options={VIEWS.map(([value, label]) => ({ value, label: value === 'calendrier' ? <><CalendarDays size={15} />{label}</> : `${label} (${homework.filter(inView[value]).length})` }))} />
      {view === 'semaine' && <WeekNav />}
      <section className="panel overflow-hidden" aria-label="Liste des devoirs">
        <div className="grid grid-cols-2 gap-2.5 border-b border-line p-3 sm:flex sm:flex-wrap sm:p-4">
          <SearchBar value={q} onChange={setQ} placeholder="Rechercher…" label="Rechercher un devoir" className="col-span-2 min-w-0 flex-1 sm:min-w-52 sm:max-w-80" />
          {filter('Matière', subjectId, setSubjectId, choices.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` })), user.role === 'etudiant')}
          {user.role !== 'etudiant' && filter('Spécialité', specialty, setSpecialty, SPECIALTIES.map((s) => ({ value: s.code, label: s.code })))}
          {filter('Type', type, setType, HOMEWORK_TYPES)}
          {filter('Statut', status, setStatus, Object.entries(STATES).map(([value, s]) => ({ value, label: s.label })))}
          {filtering && <button type="button" className="btn px-3! text-secondary hover:bg-violet-100 max-sm:col-span-2" onClick={clear}>Réinitialiser</button>}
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
      {editing && <HomeworkForm item={editing} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDialog title="Supprimer ce devoir ?" onClose={() => setDeleting(null)} message={<><strong>{deleting.title}</strong> ({S[deleting.subjectId]?.name}), {dueDate(deleting).toLowerCase()}. {deleting.personal ? '' : 'Il disparaîtra pour tout le monde. '}Cette action est irréversible.</>} onConfirm={() => { removeHomework(deleting); toast('Devoir supprimé') }} />}
    </div>
  )
}
