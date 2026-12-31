import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarCheck, Clock, Info, UserX, Plus, Printer } from 'lucide-react'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Modal from '../components/common/Modal'
import { useToast } from '../components/common/Toast'
import { Badge, EmptyState } from '../components/common/ui'
import WeekNav from '../components/common/WeekNav'
import { weekLabel } from '../components/common/time'
import ScopeChoice from '../components/timetable/ScopeChoice'
import ScheduleFilters, { NO_FILTERS } from '../components/timetable/ScheduleFilters'
import SessionModal, { SessionDetails } from '../components/timetable/SessionModal'
import WeeklyGrid from '../components/timetable/WeeklyGrid'
import TeacherProfile from '../components/teachers/TeacherProfile'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useActionParam } from '../hooks/useActionParam'
import { useSessionState } from '../hooks/useSessionState'
import { IS_PREVIEW } from '../utils/env'
import HomeworkWeek from '../components/homework/HomeworkWeek'
import { occurs } from '../utils/weeks'
import { DAYS, SLOTS, groupText, matches, plural, slotKey, slotLabel } from '../utils/scheduling'

export default function Timetable() {
  const { user } = useAuth()
  const { T } = useData()
  if (user.role === 'enseignant' && !T[user.teacherId]) return <div className="panel"><EmptyState icon={UserX} title="Votre compte n'est relié à aucune fiche enseignant" text="Demandez à l'administrateur de le relier." /></div>
  return <TimetableView own={user.role === 'enseignant' ? user.teacherId : ''} />
}

/** own : identifiant de l'enseignant connecté, qui consulte seulement ses séances. L'étudiant ne reçoit que les siennes. */
function TimetableView({ own }) {
  const data = useData()
  const base = own ? { ...NO_FILTERS, teacherId: own } : NO_FILTERS
  const readOnly = !data.canEdit, student = readOnly && !own
  const { weekSessions: sessions, yearSessions, week, weekFor, weekConflicts: conflicts, S, T, G, R, year, periods } = data
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useSessionState('planning', base, (v) => (readOnly ? base : {
    ...NO_FILTERS, ...v, groupId: G[v.groupId] ? v.groupId : '', teacherId: T[v.teacherId] ? v.teacherId : '', roomId: R[v.roomId] ? v.roomId : '', subjectId: S[v.subjectId] ? v.subjectId : '',
  }))
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [listing, setListing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [scope, setScope] = useState('week') // portée de la suppression

  const [profile, setProfile] = useState(false)

  useActionParam('nouveau', () => !readOnly && setEditing({ groupIds: [filters.groupId].filter(Boolean), teacherId: filters.teacherId, roomId: filters.roomId }))

  // Lien direct : ?seance=id ouvre la fiche, ?groupe / ?enseignant / ?salle préfiltrent
  useEffect(() => {
    const id = params.get('seance')
    const pre = { groupId: params.get('groupe'), teacherId: params.get('enseignant'), roomId: params.get('salle') }
    if (id) {
      const s = yearSessions.find((x) => x.id === id)
      const asked = params.get('semaine')
      const at = s && (week.weeks.includes(asked) && occurs(s, asked) ? asked : weekFor(s))
      if (at && (!own || s.teacherId === own)) { week.go(at); setFilters(readOnly ? base : NO_FILTERS); setViewing(s) } else toast('Cette séance n’existe plus', 'warning')
    } else if (!readOnly && Object.values(pre).some(Boolean)) setFilters({ ...NO_FILTERS, ...Object.fromEntries(Object.entries(pre).filter(([, v]) => v)) })
    else return
    setParams({}, { replace: true })
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps

  const text = (s) => [S[s.subjectId]?.name, S[s.subjectId]?.code, T[s.teacherId]?.name, groupText(s, G), R[s.roomId]?.name, s.type, DAYS[s.day]].join(' ')

  const cells = useMemo(() => {
    const { groupId, teacherId, roomId, subjectId, q } = filters
    const entity = groupId || teacherId || roomId
    const match = (s) => (!groupId || s.groupIds.includes(groupId)) && (!teacherId || s.teacherId === teacherId) && (!roomId || s.roomId === roomId) && (!subjectId || s.subjectId === subjectId) &&
      matches(text(s), q)
    // Une séance hors sélection rend quand même le créneau occupé pour la ressource filtrée
    const related = (s) => !entity || s.groupIds.includes(groupId) || s.teacherId === teacherId || s.roomId === roomId
    const out = {}
    DAYS.forEach((_, day) => SLOTS.forEach(({ id: slot }) => {
      const key = slotKey(day, slot)
      const here = sessions.filter((s) => s.day === day && s.slot === slot)
      // Conflits d'abord : ils ne doivent jamais être masqués par « + n autres »
      const visible = here.filter(match).sort((a, b) => !!conflicts.bySession[b.id] - !!conflicts.bySession[a.id])
      const hidden = here.filter((s) => !match(s) && related(s))
      const blocked = !!(T[teacherId]?.unavailable?.includes(key) || R[roomId]?.unavailable?.includes(key) || R[roomId]?.status === 'Maintenance')
      const status = visible.some((s) => conflicts.bySession[s.id]) ? 'conflict' : visible.length || hidden.length ? 'busy' : blocked ? 'blocked' : 'free'
      out[key] = { day, slot, visible, hidden, blocked, status }
    }))
    return out
  }, [filters, sessions, conflicts, S, T, G, R, periods])

  const list = Object.values(cells)
  const count = (st) => list.filter((c) => c.status === st).length
  const shown = list.flatMap((c) => c.visible)
  const title = [G[filters.groupId]?.name, T[filters.teacherId]?.name, R[filters.roomId]?.name, S[filters.subjectId]?.name].filter(Boolean).join(' · ') || (student ? 'Mon emploi du temps' : 'Tous les groupes')

  // Recherche sans résultat dans la sélection : on propose les autres groupes
  const elsewhere = filters.q.trim() && !shown.length ? sessions.filter((s) => matches(text(s), filters.q)).length : 0

  const create = (day, slot) => setEditing({ day, slot, groupIds: [filters.groupId].filter(Boolean), teacherId: filters.teacherId || S[filters.subjectId]?.teacherId || '', roomId: filters.roomId, subjectId: filters.subjectId })
  const save = (s, scope) => {
    data.saveSession(s, scope)
    setEditing(null)
    // La séance enregistrée doit rester visible
    if (filters.groupId && !s.groupIds.includes(filters.groupId)) setFilters({ ...NO_FILTERS, groupId: s.groupIds[0] })
    toast(`Séance ${s.id ? 'modifiée' : 'ajoutée'} : ${slotLabel(s.day, s.slot)}, ${scope === 'week' ? 'cette semaine' : 'toutes les semaines'}`)
  }

  // Ouverture sur la dernière semaine planifiée quand celle en cours n'a pas encore d'emploi du temps
  const waiting = week.current !== week.today && week.key === week.current && week.weeks.includes(week.today)

  const slotSessions = listing && [...cells[slotKey(listing.day, listing.slot)].visible, ...cells[slotKey(listing.day, listing.slot)].hidden]

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div className="no-print"><WeekNav /></div>
      {!readOnly && <ScheduleFilters value={filters} onChange={setFilters} count={shown.length} />}
      <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${own ? 'max-md:order-last' : ''}`}>
        <h2 className="text-[17px] font-semibold">{title}<span className="ml-2 font-normal text-muted">{plural(shown.length, 'séance')}<span className="hidden print:inline"> · {weekLabel(week.monday)} · {year}</span></span></h2>
        {!student && <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          {[['bg-slate-300', count('free'), 'libre'], ['bg-secondary', count('busy'), 'occupé'], ['bg-warning', count('conflict'), 'en conflit', 'en conflit'], ['bg-slate-400', count('blocked'), 'non disponible']].map(([dot, n, one, many]) => <li key={one} className={`flex items-center gap-1.5 ${n && one === 'en conflit' ? 'font-semibold' : 'max-md:hidden'}`}><span className={`size-2 rounded-full ${dot}`} />{plural(n, one, many)}</li>)}
        </ul>}
        <div className={`no-print ml-auto flex gap-2 ${readOnly ? 'max-sm:w-full' : 'max-md:hidden'}`}>
          {student ? null : readOnly
            ? <button type="button" className="btn-outline max-sm:flex-1" onClick={() => setProfile(true)}><CalendarCheck size={16} />Mes disponibilités</button>
            : <Link to="/plages" className="btn-outline"><Clock size={16} />Plages horaires</Link>}
          {!IS_PREVIEW && <button type="button" className="btn-outline max-md:hidden" onClick={() => window.print()}><Printer size={16} />Imprimer</button>}
        </div>
      </div>
      {!shown.length && (
        <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-accent-50 px-4 py-3">
          <Info size={18} className="shrink-0 text-secondary" />
          <p className="min-w-0 flex-1">{filters.q.trim()
            ? <>Aucune séance pour « {filters.q.trim()} » dans cette sélection.{elsewhere > 0 && ` ${plural(elsewhere, 'séance trouvée', 'séances trouvées')} ailleurs.`}</>
            : <>Aucune séance cette semaine{student ? '' : ` pour ${title}`}.{!readOnly && ' Touchez un créneau libre pour en ajouter une.'}</>}</p>
          {elsewhere > 0 && <button type="button" className="btn-primary max-sm:w-full" onClick={() => setFilters({ ...NO_FILTERS, q: filters.q })}>Chercher partout</button>}
        </div>
      )}
      {waiting && shown.length > 0 && <p role="status" className="no-print flex items-start gap-2.5 rounded-xl bg-accent-50 px-4 py-3"><Info size={18} className="mt-0.5 shrink-0 text-secondary" />La semaine en cours n'a pas encore d'emploi du temps. Voici le dernier disponible.</p>}
      {/* Téléphone : la journée d'abord, les devoirs de la semaine ensuite */}
      <div className="max-md:order-last empty:hidden"><HomeworkWeek filters={filters} subjectIds={shown.map((s) => s.subjectId)} /></div>
      <WeeklyGrid jumpKey={JSON.stringify([filters, week.key])} cells={cells} filter={filters.status} readOnly={readOnly} onCreate={create} onOpen={setViewing} onList={(day, slot) => setListing({ day, slot })} />

      {listing && (
        <Modal title={slotLabel(listing.day, listing.slot)} subtitle={plural(slotSessions.length, 'séance')} onClose={() => setListing(null)} footer={!readOnly && <button type="button" className="btn-primary" onClick={() => { setListing(null); create(listing.day, listing.slot) }}><Plus size={16} />Ajouter sur ce créneau</button>}>
          <ul className="-mx-2 divide-y divide-line">
            {slotSessions.map((s) => <li key={s.id}><button type="button" onClick={() => { setListing(null); setViewing(s) }} className="flex w-full items-center gap-3 rounded px-2 py-2.5 text-left hover:bg-slate-50"><span className="min-w-0 flex-1"><span className="block font-medium">{S[s.subjectId]?.name}</span><span className="block text-sm text-muted">{s.type} · {groupText(s, G)} · {T[s.teacherId]?.name} · {R[s.roomId]?.name}</span></span>{conflicts.bySession[s.id] && <Badge tone="orange">Conflit</Badge>}</button></li>)}
          </ul>
        </Modal>
      )}
      {profile && <TeacherProfile id={own} onClose={() => setProfile(false)} />}
      {viewing && <SessionDetails readOnly={readOnly} session={viewing} onClose={() => setViewing(null)}
        onEdit={() => { setEditing(viewing); setViewing(null) }} onDelete={() => { setScope('week'); setDeleting(viewing); setViewing(null) }}
        onDuplicate={() => { const { id, day, slot, week: _w, skip, origin, ...copy } = viewing;
          setEditing(copy); setViewing(null) }} />}
      {editing && <SessionModal session={editing} onClose={() => setEditing(null)} onSave={save} />}
      {deleting && <ConfirmDialog title="Supprimer cette séance ?" onClose={() => setDeleting(null)} message={<><strong>{S[deleting.subjectId]?.name}</strong> ({deleting.type}, {groupText(deleting, G)}), {slotLabel(deleting.day, deleting.slot)}. Le créneau redeviendra libre.
        {deleting.week ? <p className="mt-2">Cette séance n'existe que cette semaine.</p> : <div className="mt-4"><ScopeChoice label="Supprimer pour" value={scope} onChange={setScope} /></div>}</>} onConfirm={() => { data.removeSession(deleting, scope); toast(deleting.week || scope === 'week' ? 'Séance supprimée pour cette semaine' : 'Séance supprimée de toutes les semaines') }} />}
    </div>
  )
}
