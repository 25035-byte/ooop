import { useEffect, useId, useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { AlertTriangle, CheckCircle2, Copy, Pencil, Trash2 } from 'lucide-react'
import { SESSION_TYPES } from '../../data/mockData'
import { useData } from '../../context/DataContext'
import { DAYS, SLOTS, checkSession, slotLabel, slotOf } from '../../utils/scheduling'
import FormField from '../common/FormField'
import Modal from '../common/Modal'
import { Badge } from '../common/ui'

export function SessionDetails({ session: s, onClose, onEdit, onDelete, onDuplicate, readOnly }) {
  const { S, T, G, R, conflicts } = useData()
  const issues = conflicts.bySession[s.id] ?? []
  const t = T[s.teacherId], g = G[s.groupId], r = R[s.roomId]
  const rows = [
    ['Enseignant', t?.name, t?.department], ['Groupe', g?.name, g && `${g.students} étudiants · ${g.level}, tronc commun`],
    ['Salle', r?.name, r && `${r.capacity} places · ${r.building}`], ['Horaire', DAYS[s.day], `${s.slot} · ${slotOf(s.slot).start}–${slotOf(s.slot).end}`],
  ]
  return (
    <Modal side title={S[s.subjectId]?.name ?? 'Séance'} subtitle={S[s.subjectId]?.code} onClose={onClose} footer={!readOnly && <>
      <button type="button" className="btn mr-auto text-danger hover:bg-red-50" onClick={onDelete}><Trash2 size={16} />Supprimer</button>
      <button type="button" className="btn-outline" onClick={onDuplicate}><Copy size={16} />Dupliquer</button>
      <button type="button" className="btn-primary" onClick={onEdit}><Pencil size={16} />Modifier</button>
    </>}>
      <div className="mb-4 flex gap-2"><Badge tone={issues.length ? 'orange' : 'red'}>{issues.length ? 'Conflit' : 'Occupé'}</Badge><Badge tone="blue">{s.type}</Badge></div>
      {issues.length > 0 && <ul className="mb-4 space-y-1.5 rounded-md bg-amber-50 p-3 text-amber-950">{issues.map((c, i) => <li key={i} className="flex gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />{c.message}</li>)}</ul>}
      <dl className="grid gap-4">
        {rows.map(([k, v, sub]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-medium">{v ?? '—'}</dd>{sub && <dd className="text-sm text-muted">{sub}</dd>}</div>)}
        {s.note && <div className="sm:col-span-2"><dt className="text-sm text-muted">Note</dt><dd className="whitespace-pre-wrap">{s.note}</dd></div>}
      </dl>
    </Modal>
  )
}

/** Création / modification avec contrôle des conflits en direct. */
export default function SessionModal({ session, onClose, onSave }) {
  const { subjects, teachers, groups, rooms, sessions, maps, S, G } = useData()
  const id = useId()
  const form = useForm({ defaultValues: { subjectId: '', teacherId: '', groupId: '', roomId: '', slot: '', type: 'Cours', note: '', ...session, day: session.day == null ? '' : String(session.day) } })
  const v = form.watch()
  const placed = v.day !== '' && v.slot !== ''

  // La matière propose son enseignant attitré
  useEffect(() => {
    const sub = form.watch((val, { name }) => { if (name !== 'subjectId' || !S[val.subjectId]) return
      const { teacherId, groupIds } = S[val.subjectId]
      if (teacherId) form.setValue('teacherId', teacherId, { shouldValidate: true })
      if (!val.groupId && groupIds.length === 1) form.setValue('groupId', groupIds[0], { shouldValidate: true })
    })
    return () => sub.unsubscribe()
  }, [form, S])

  const draft = { ...v, id: session.id, day: Number(v.day) }
  const issues = placed ? checkSession(draft, sessions, maps) : []

  const freeRooms = useMemo(() => {
    if (!placed) return []
    const busy = new Set(sessions.filter((s) => s.id !== session.id && s.day === Number(v.day) && s.slot === v.slot).map((s) => s.roomId))
    return rooms.filter((r) => !busy.has(r.id) && r.status !== 'Maintenance' && !r.unavailable?.includes(`${v.day}-${v.slot}`) && r.capacity >= (G[v.groupId]?.students ?? 0)).sort((a, b) => a.capacity - b.capacity)
  }, [placed, v.day, v.slot, v.groupId, sessions, rooms, G, session.id])
  const freeIds = new Set(freeRooms.map((r) => r.id))
  const opt = (l) => l.map((x) => ({ value: x.id, label: x.name }))

  return (
    <Modal title={session.id ? 'Modifier la séance' : 'Nouvelle séance'} subtitle={placed ? slotLabel(Number(v.day), v.slot) : 'Choisissez un jour et un créneau'} onClose={onClose} dirty={form.formState.isDirty} footer={(close) => <>
      <button type="button" className="btn-outline" onClick={close}>Annuler</button>
      <button type="submit" form={id} className="btn-primary">{issues.length ? 'Enregistrer malgré le conflit' : 'Enregistrer'}</button>
    </>}>
      <FormProvider {...form}>
        <form id={id} noValidate onSubmit={form.handleSubmit((x) => onSave({ ...session, ...x, day: Number(x.day) }))} className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-4">
          <FormField name="subjectId" label="Matière" type="select" required options={[...subjects].sort((a, b) => b.groupIds.includes(v.groupId) - a.groupIds.includes(v.groupId)).map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` }))} />
          <FormField name="type" label="Type de séance" type="select" required options={SESSION_TYPES} />
          <FormField name="teacherId" label="Enseignant" type="select" required options={opt(teachers)} />
          <FormField name="groupId" label="Groupe" type="select" required options={groups.map((g) => ({ value: g.id, label: `${g.name} (${g.students} étudiants)` }))} />
          <FormField name="day" label="Jour" type="select" required half options={DAYS.map((d, i) => ({ value: String(i), label: d }))} />
          <FormField name="slot" label="Créneau" type="select" required half options={SLOTS.map((s) => ({ value: s.id, label: `${s.id} · ${s.start}–${s.end}` }))} />
          <div className="col-span-2">
            <FormField name="roomId" label="Salle" type="select" required options={rooms.map((r) => ({ value: r.id, label: `${r.name} (${r.capacity} places)${placed && !freeIds.has(r.id) ? ' – non adaptée ou occupée' : ''}` }))} />
            {placed && <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-muted">{freeRooms.length ? 'Salles adaptées et libres :' : 'Aucune salle adaptée n’est libre sur ce créneau.'}</span>
              {freeRooms.slice(0, 4).map((r) => <button key={r.id} type="button" aria-pressed={v.roomId === r.id} onClick={() => form.setValue('roomId', r.id, { shouldValidate: true })} className={`rounded border px-2 py-0.5 font-medium pointer-coarse:py-2 ${v.roomId === r.id ? 'border-secondary bg-violet-50 text-violet-800' : 'border-green-300 bg-green-50 text-green-800 hover:bg-green-100'}`}>{r.name}</button>)}
            </div>}
          </div>
          <FormField name="note" label="Note (facultatif)" type="textarea" full />
          {placed && (v.teacherId || v.groupId || v.roomId) && (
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
