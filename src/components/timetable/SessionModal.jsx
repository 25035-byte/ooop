import { useEffect, useId, useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, ClipboardList, Copy, Pencil, Trash2 } from 'lucide-react'
import { SESSION_TYPES } from '../../data/mockData'
import { useData } from '../../context/DataContext'
import { DAYS, SLOTS, checkSession, groupText, isOnline, plural, slotLabel, slotOf } from '../../utils/scheduling'
import { addDays, commonWeek, dateOf, shortDate } from '../../utils/weeks'
import FormField, { asList } from '../common/FormField'
import { STATES, homeworkWeek, isLate, isUpcoming, stateOf } from '../homework/homework'
import Modal from '../common/Modal'
import { weekLabel } from '../common/time'
import { Badge, TypeTag } from '../common/ui'
import { specialtyText } from '../subjects/fields'
import ScopeChoice from './ScopeChoice'

export function SessionDetails({ session: s, onClose, onEdit, onDelete, onDuplicate, readOnly }) {
  const { S, T, G, R, week, weekConflicts: conflicts, homework, canHomework } = useData()
  const issues = conflicts.bySession[s.id] ?? []
  const t = T[s.teacherId], r = R[s.roomId]
  const size = s.groupIds.reduce((n, id) => n + (Number(G[id]?.students) || 0), 0), level = G[s.groupIds[0]]?.level
  // Devoirs de la matière : semaine affichée et ceux qui restent à remettre
  const tasks = homework.filter((h) => h.subjectId === s.subjectId && (homeworkWeek(h) === week.key || isLate(h) || isUpcoming(h)))
  const rows = [
    ['Enseignant', t?.name, t?.department], [s.groupIds.length > 1 ? 'Groupes' : 'Groupe', groupText(s, G) || null, [level, size > 0 && plural(size, 'étudiant')].filter(Boolean).join(' · ')],
    ['Salle', r?.name, r && [!isOnline(r) && r.type, r.capacity && `${r.capacity} places`, r.building].filter(Boolean).join(' · ')], ['Horaire', `${DAYS[s.day]} ${shortDate(addDays(week.monday, s.day))}`, `${s.slot} · ${slotOf(s.slot).start}–${slotOf(s.slot).end}`],
    ['Répétition', s.week ? 'Cette semaine seulement' : 'Toutes les semaines', s.week && weekLabel(week.monday)],
  ]
  return (
    <Modal side title={S[s.subjectId]?.name ?? 'Séance'} subtitle={S[s.subjectId] && [S[s.subjectId].code, S[s.subjectId].level, specialtyText(S[s.subjectId])].filter(Boolean).join(' · ')} onClose={onClose} footer={!readOnly && <>
      <button type="button" className="btn mr-auto text-danger hover:bg-red-50" onClick={onDelete}><Trash2 size={16} />Supprimer</button>
      <button type="button" className="btn-outline" onClick={onDuplicate}><Copy size={16} />Dupliquer</button>
      <button type="button" className="btn-primary" onClick={onEdit}><Pencil size={16} />Modifier</button>
    </>}>
      <div className="mb-4 flex gap-2"><TypeTag type={s.type} />{issues.length > 0 && <Badge tone="orange">Conflit</Badge>}</div>
      {issues.length > 0 && <ul className="mb-4 space-y-1.5 rounded-md bg-amber-50 p-3 text-amber-950">{issues.map((c, i) => <li key={i} className="flex gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />{c.message}</li>)}</ul>}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
        {rows.map(([k, v, sub]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-medium">{v ?? '—'}</dd>{sub && <dd className="text-sm text-muted">{sub}</dd>}</div>)}
        <div className="col-span-2 border-t border-line pt-3">
          <dt className="flex items-center justify-between gap-3 text-sm text-muted">Devoirs{canHomework(s.subjectId) && <Link to={`/devoirs?action=nouveau&matiere=${s.subjectId}`} className="inline-flex min-h-9 items-center gap-1.5 font-medium text-secondary hover:underline pointer-coarse:min-h-11"><ClipboardList size={15} />Ajouter un devoir</Link>}</dt>
          {tasks.length ? tasks.map((h) => <dd key={h.id} className="flex flex-wrap items-center gap-x-2 py-0.5"><span className="font-medium">{h.title}</span><span className="text-sm text-muted">pour le {shortDate(dateOf(h.due))}</span><Badge tone={STATES[stateOf(h)].tone}>{STATES[stateOf(h)].label}</Badge></dd>) : <dd>Aucun devoir</dd>}
        </div>
        {s.note && <div className="col-span-2"><dt className="text-sm text-muted">Note</dt><dd className="whitespace-pre-wrap">{s.note}</dd></div>}
      </dl>
    </Modal>
  )
}

/** Création / modification, pour une semaine ou pour toutes, avec contrôle des conflits en direct. */
export default function SessionModal({ session, onClose, onSave }) {
  const { subjects, teachers, groups, rooms, yearSessions, weekSessions, weekOrder, maps, S, G } = useData()
  const id = useId()
  const form = useForm({ defaultValues: { subjectId: '', teacherId: '', groupIds: [], roomId: '', slot: '', type: 'CM', note: '', scope: 'week', ...session, day: session.day == null ? '' : String(session.day) } })
  const raw = form.watch()
  const v = { ...raw, groupIds: asList(raw.groupIds) }
  const placed = v.day !== '' && v.slot !== ''

  // La matière propose son enseignant attitré
  useEffect(() => {
    const sub = form.watch((val, { name }) => { if (name !== 'subjectId' || !S[val.subjectId]) return
      const { teacherId, groupIds, level } = S[val.subjectId]
      if (teacherId) form.setValue('teacherId', teacherId, { shouldValidate: true })
      // Les groupes doivent être du niveau de la matière
      const kept = asList(val.groupIds).filter((id) => !level || G[id]?.level === level)
      form.setValue('groupIds', kept.length ? kept : groupIds.length === 1 ? groupIds : [])
    })
    return () => sub.unsubscribe()
  }, [form, S, G])

  // « Toutes les semaines » : contrôle sur l'année entière, sauf les semaines où la séance est remplacée
  const everyWeek = v.scope === 'all'
  const draft = { ...v, id: session.id, day: Number(v.day), week: '', skip: session.week ? [] : session.skip ?? [] }
  const others = (everyWeek ? yearSessions.filter((s) => s.id !== session.origin && commonWeek([s, draft], weekOrder)) : weekSessions).filter((s) => s.id !== session.id)
  const issues = placed ? checkSession(draft, others, maps, everyWeek ? weekOrder : undefined) : []

  const freeRooms = useMemo(() => {
    if (!placed) return []
    const busy = new Set(others.filter((s) => s.day === Number(v.day) && s.slot === v.slot).map((s) => s.roomId))
    return rooms.filter((r) => (isOnline(r) || !busy.has(r.id)) && r.status !== 'Maintenance' && !r.unavailable?.includes(`${v.day}-${v.slot}`) && (!r.capacity || r.capacity >= v.groupIds.reduce((n, id) => n + (Number(G[id]?.students) || 0), 0))).sort((a, b) => a.capacity - b.capacity)
  }, [placed, v.day, v.slot, String(v.groupIds), v.scope, yearSessions, weekSessions, rooms, G, session.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const freeIds = new Set(freeRooms.map((r) => r.id))
  // Matières du niveau du groupe en premier, puis par niveau
  const wanted = G[session.groupIds?.[0]]?.level
  const sorted = [...subjects].sort((a, b) => (b.level === wanted) - (a.level === wanted) || a.level.localeCompare(b.level) || a.name.localeCompare(b.name, 'fr'))
  const level = S[v.subjectId]?.level
  const opt = (l) => l.map((x) => ({ value: x.id, label: x.name }))

  return (
    <Modal title={session.id ? 'Modifier la séance' : 'Nouvelle séance'} subtitle={placed ? slotLabel(Number(v.day), v.slot) : 'Choisissez un jour et un créneau'} onClose={onClose} dirty={form.formState.isDirty} footer={(close) => <>
      <button type="button" className="btn-outline" onClick={close}>Annuler</button>
      <button type="submit" form={id} className="btn-primary">{issues.length ? 'Enregistrer malgré le conflit' : 'Enregistrer'}</button>
    </>}>
      <FormProvider {...form}>
        <form id={id} noValidate onSubmit={form.handleSubmit((x) => { const { scope, ...values } = x; onSave({ ...session, ...values, groupIds: asList(x.groupIds), day: Number(x.day) }, scope) })} className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-4">
          <FormField name="subjectId" label="Matière" type="select" required options={sorted.map((s) => ({ value: s.id, label: `${s.level ? `${s.level} · ` : ''}${s.name} (${s.code})` }))} />
          <FormField name="type" label="Type de séance" type="select" required options={SESSION_TYPES} />
          <FormField name="teacherId" label="Enseignant" type="select" required options={opt(teachers)} />
          <FormField name="groupIds" label="Groupes" type="checkboxes" chips required full empty="Aucun groupe à ce niveau." hint={level && `Groupes de ${level}, le niveau de la matière`} rules={{ validate: (x) => (!asList(x).length ? 'Choisissez au moins un groupe' : asList(x).every((id) => !level || G[id]?.level === level) || `Choisissez des groupes de ${level}`) }} options={groups.filter((g) => !level || g.level === level || v.groupIds.includes(g.id)).sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true })).map((g) => ({ value: g.id, label: g.name }))} />
          <FormField name="day" label="Jour" type="select" required half options={DAYS.map((d, i) => ({ value: String(i), label: d }))} />
          <FormField name="slot" label="Créneau" type="select" required half options={SLOTS.map((s) => ({ value: s.id, label: `${s.id} · ${s.start}–${s.end}` }))} />
          <div className="col-span-2">
            <FormField name="roomId" label="Salle" type="select" required options={rooms.map((r) => ({ value: r.id, label: `${r.name}${r.capacity ? ` (${r.capacity} places)` : ''}${placed && !freeIds.has(r.id) ? ' – non adaptée ou occupée' : ''}` }))} />
            {placed && <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-muted">{freeRooms.length ? 'Salles adaptées et libres :' : 'Aucune salle adaptée n’est libre sur ce créneau.'}</span>
              {freeRooms.slice(0, 4).map((r) => <button key={r.id} type="button" aria-pressed={v.roomId === r.id} onClick={() => form.setValue('roomId', r.id, { shouldValidate: true })} className={`rounded-lg border px-2.5 py-0.5 font-medium pointer-coarse:min-h-11 ${v.roomId === r.id ? 'border-secondary bg-accent-50 text-accent-800' : 'border-green-300 bg-green-50 text-green-800 hover:bg-green-100'}`}>{r.name}</button>)}
            </div>}
          </div>
          <div className="col-span-2"><ScopeChoice label="Appliquer à" value={v.scope} onChange={(s) => form.setValue('scope', s, { shouldDirty: true })} /></div>
          <FormField name="note" label="Note (facultatif)" type="textarea" full />
          {placed && (v.teacherId || v.groupIds.length > 0 || v.roomId) && (
            <div role="status" className={`rounded-md p-3 col-span-2 ${issues.length ? 'bg-amber-50 text-amber-950' : 'bg-green-50 text-green-900'}`}>
              {issues.length ? <ul className="space-y-1.5">{issues.map((c, i) => <li key={i} className="flex gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />{c.message}</li>)}</ul>
                : <p className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" />Aucun conflit détecté sur ce créneau.</p>}
            </div>
          )}
        </form>
      </FormProvider>
    </Modal>
  )
}
