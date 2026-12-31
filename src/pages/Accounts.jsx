import { useEffect, useId, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { Check, Copy, KeyRound, Pencil, Trash2, UserCheck, UserX } from 'lucide-react'
import ConfirmDialog from '../components/common/ConfirmDialog'
import DataTable from '../components/common/DataTable'
import FormField, { asList } from '../components/common/FormField'
import Modal from '../components/common/Modal'
import SearchBar from '../components/common/SearchBar'
import { useToast } from '../components/common/Toast'
import { Badge } from '../components/common/ui'
import { ROLES, useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { LEVELS, SPECIALTIES } from '../data/mockData'
import { useSessionState } from '../hooks/useSessionState'
import { useActionParam } from '../hooks/useActionParam'
import { PASSWORD_RULE, randomPassword } from '../utils/password'
import { matches } from '../utils/scheduling'

function AccountForm({ account, onClose, onCreated }) {
  const { user, accounts, saveAccount, emailTaken, isLastAdmin } = useAuth()
  const { teachers, groups } = useData()
  const toast = useToast()
  const id = useId()
  const isNew = !account.id
  const [reset, setReset] = useState(isNew || !!account.reset)
  const form = useForm({ defaultValues: { name: '', email: '', role: '', teacherId: '', level: '', specialty: '', groupIds: [], ...account, password: isNew || account.reset ? randomPassword() : '' } })
  const role = form.watch('role'), level = form.watch('level')
  const lockedRole = !isNew && (account.id === user.id || isLastAdmin(account.id))
  const free = teachers.filter((t) => t.id === account.teacherId || !accounts.some((a) => a.teacherId === t.id))

  // Nouveau compte : choisir l'enseignant remplit son nom et son e-mail
  useEffect(() => {
    if (!isNew) return
    const sub = form.watch((v, { name }) => {
      const t = name === 'teacherId' && teachers.find((x) => x.id === v.teacherId)
      if (t) { form.setValue('name', t.name, { shouldValidate: true }); form.setValue('email', t.email, { shouldValidate: true }) }
    })
    return () => sub.unsubscribe()
  }, [form, teachers, isNew])

  const submit = async (v) => {
    const data = { ...v, groupIds: asList(v.groupIds), id: account.id, role: lockedRole ? account.role : v.role, password: reset ? v.password : '' }
    try { await saveAccount(data) } catch (e) { return toast(e.message, 'error') }
    onClose()
    if (reset) onCreated({ name: v.name, email: v.email.trim().toLowerCase(), password: v.password })
    else toast(account.pending ? `Inscription de ${v.name} validée` : `Compte de ${v.name} modifié`)
  }
  return (
    <Modal title={isNew ? 'Nouveau compte' : account.pending ? `Valider l'inscription de ${account.name}` : `Compte de ${account.name}`} onClose={onClose} dirty={form.formState.isDirty && !form.formState.isSubmitting} footer={(close) => <>
      <button type="button" className="btn-outline" onClick={close}>Annuler</button>
      <button type="submit" form={id} disabled={form.formState.isSubmitting} className="btn-primary">{isNew ? 'Créer le compte' : account.pending ? 'Valider le compte' : 'Enregistrer'}</button>
    </>}>
      <FormProvider {...form}>
        <form id={id} noValidate onSubmit={form.handleSubmit(submit)} className="grid grid-cols-2 gap-4">
          {account.pending && <p className="col-span-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-900">Vérifiez que cette personne est bien celle qu'elle dit être : l'e-mail n'a pas été contrôlé.</p>}
          {lockedRole ? <p className="col-span-2 rounded-lg bg-slate-100 px-3 py-2 text-slate-700">Rôle : <strong>{ROLES[account.role].label}</strong> (non modifiable ici)</p>
            : <FormField full name="role" label="Rôle" type="select" required options={Object.entries(ROLES).map(([value, r]) => ({ value, label: r.label }))} hint={ROLES[role]?.text} />}
          {role === 'enseignant' && <FormField full name="teacherId" label="Enseignant concerné" type="select" required options={free.map((t) => ({ value: t.id, label: `${t.name}${t.department && ' · '}${t.department}` }))} hint="Le compte affichera son emploi du temps" />}
          {role === 'etudiant' && <>
            <FormField half name="level" label="Niveau" type="select" required options={LEVELS} rules={{ onChange: () => form.setValue('groupIds', []) }} />
            <FormField half name="specialty" label="Spécialité" type="select" required options={SPECIALTIES.map((s) => s.code)} />
            <FormField full chips name="groupIds" label="Groupes" type="checkboxes" empty="Choisissez un niveau." hint="Cochez tous ses groupes : classe, TD et TP. Aucun choix : toutes les séances de sa spécialité" options={groups.filter((g) => g.level === level).sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true })).map((g) => ({ value: g.id, label: g.name }))} />
          </>}
          <FormField name="name" label="Nom complet" required autoComplete="off" />
          <FormField name="email" label="E-mail de connexion" type="email" required autoComplete="off" rules={{ validate: (v) => !emailTaken(v, account.id) || 'Un compte utilise déjà cet e-mail' }} />
          {reset ? <div className="col-span-2">
            <FormField full name="password" label="Mot de passe provisoire" required autoComplete="off" rules={PASSWORD_RULE} hint="La personne devra le changer à sa première connexion" />
            <button type="button" className="mt-1 py-1 text-sm font-medium text-secondary hover:underline" onClick={() => form.setValue('password', randomPassword(), { shouldValidate: true })}>En proposer un autre</button>
          </div> : account.id !== user.id && !account.pending && <button type="button" className="btn-outline col-span-2" onClick={() => { form.setValue('password', randomPassword()); setReset(true) }}><KeyRound size={16} />Donner un nouveau mot de passe</button>}
        </form>
      </FormProvider>
    </Modal>
  )
}

/** Identifiants à transmettre : le mot de passe n'est plus consultable ensuite. */
function Credentials({ data, onClose }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(`OptiPlan\nE-mail : ${data.email}\nMot de passe provisoire : ${data.password}`); setCopied(true) } catch { setCopied(false) }
  }
  return (
    <Modal size="sm" title={`Accès de ${data.name}`} subtitle="Transmettez ces identifiants. Le mot de passe ne sera plus affiché." onClose={onClose} footer={<>
      <button type="button" className="btn-outline" onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Copié' : 'Copier'}</button>
      <button type="button" className="btn-primary" onClick={onClose}>Terminé</button>
    </>}>
      <dl className="grid gap-3 select-text">
        <div><dt className="text-sm text-muted">E-mail</dt><dd className="break-all font-medium">{data.email}</dd></div>
        <div><dt className="text-sm text-muted">Mot de passe provisoire</dt><dd className="text-lg font-bold tracking-wide" data-testid="password">{data.password}</dd></div>
      </dl>
    </Modal>
  )
}

export default function Accounts() {
  const { user, accounts: all, setActive, removeAccount, isLastAdmin, refreshAccounts } = useAuth()
  const accounts = all.filter((a) => !a.pending), pending = all.filter((a) => a.pending)
  useEffect(() => { refreshAccounts().catch(() => {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const { T } = useData()
  const toast = useToast()
  const [q, setQ] = useSessionState('comptes:q', '')
  const [role, setRole] = useSessionState('comptes:role', '')
  const [editing, setEditing] = useState(null)
  const [created, setCreated] = useState(null)
  const [deleting, setDeleting] = useState(null)
  useActionParam('nouveau', () => setEditing({}))

  const run = (work, done) => work.then(() => toast(done), (e) => toast(e.message, 'error'))
  const linked = (a) => (a.role === 'etudiant' ? [a.level, a.specialty].filter(Boolean).join(' · ') : a.role === 'enseignant' ? T[a.teacherId]?.name ?? '' : '')
  const shown = accounts.filter((a) => (!role || a.role === role) && matches(`${a.name} ${a.email} ${ROLES[a.role].label}`, q))
  const fixed = (a) => a.id === user.id || isLastAdmin(a.id)
  const status = (a) => (!a.active ? ['Désactivé', 'gray'] : a.temporary ? ['Mot de passe provisoire', 'orange'] : ['Actif', 'green'])
  return (
    <div className="space-y-4">
    {pending.length > 0 && <section className="panel overflow-hidden" aria-labelledby="attente">
      <h2 id="attente" className="border-b border-line px-4 py-3 text-[17px] font-semibold">{pending.length === 1 ? '1 inscription à valider' : `${pending.length} inscriptions à valider`}</h2>
      <ul className="divide-y divide-line">{pending.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
          <div className="min-w-0 flex-1 basis-56 wrap-break-word"><p className="font-medium">{a.name}</p><p className="text-sm text-muted">{[a.email, ROLES[a.role].label, a.level, a.specialty].filter(Boolean).join(' · ')}</p></div>
          <div className="flex gap-2"><button type="button" className="btn-outline" aria-label={`Refuser ${a.name}`} onClick={() => setDeleting(a)}>Refuser</button><button type="button" className="btn-primary" aria-label={`Valider ${a.name}`} onClick={() => setEditing(a)}><UserCheck size={16} />Valider</button></div>
        </li>))}</ul>
    </section>}
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
        <SearchBar value={q} onChange={setQ} placeholder="Rechercher un compte" className="min-w-0 flex-1 basis-48 sm:w-72 sm:flex-none" />
        <select aria-label="Rôle" value={role} onChange={(e) => setRole(e.target.value)} className="field flex-1 basis-40 sm:w-44! sm:flex-none"><option value="">Tous les rôles</option>{Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}</select>
      </div>
      <DataTable caption="Comptes" resetKey={`${q}|${role}`} rows={shown} onRowClick={setEditing} empty={{ title: 'Aucun compte trouvé', text: 'Modifiez la recherche ou le rôle.' }}
        columns={[
          { key: 'name', label: 'Compte', render: (a) => <><span className="block font-medium">{a.name}{a.id === user.id && ' (vous)'}</span><span className="block text-sm text-muted">{a.email}</span></> },
          { key: 'role', brief: true, label: 'Rôle', render: (a) => <Badge tone={ROLES[a.role].tone}>{ROLES[a.role].label}</Badge> },
          { key: 'teacher', label: 'Relié à', sort: linked, render: (a) => linked(a) || (a.role !== 'enseignant' ? '—' : <Badge tone="red">Fiche supprimée</Badge>) },
          { key: 'status', label: 'Statut', sort: (a) => status(a)[0], render: (a) => { const [l, t] = status(a); return <Badge tone={t}>{l}</Badge> } },
        ]}
        actions={(a) => <>
          {!fixed(a) && <button type="button" className="btn-icon" title={a.active ? 'Désactiver' : 'Réactiver'} aria-label={`${a.active ? 'Désactiver' : 'Réactiver'} ${a.name}`} onClick={() => run(setActive(a.id, !a.active), `Compte de ${a.name} ${a.active ? 'désactivé' : 'réactivé'}`)}>{a.active ? <UserX size={16} /> : <UserCheck size={16} />}</button>}
          <button type="button" className="btn-icon" title="Modifier" aria-label={`Modifier ${a.name}`} onClick={() => setEditing(a)}><Pencil size={16} /></button>
          {!fixed(a) && <button type="button" className="btn-icon hover:text-danger!" title="Supprimer" aria-label={`Supprimer ${a.name}`} onClick={() => setDeleting(a)}><Trash2 size={16} /></button>}
        </>} />
      {editing && <AccountForm account={editing} onClose={() => setEditing(null)} onCreated={setCreated} />}
      {created && <Credentials data={created} onClose={() => setCreated(null)} />}
      {deleting && <ConfirmDialog title={deleting.pending ? `Refuser l'inscription de ${deleting.name} ?` : `Supprimer le compte de ${deleting.name} ?`} message={deleting.pending ? 'La demande sera supprimée.' : 'Cette personne ne pourra plus se connecter. Sa fiche et ses séances sont conservées.'} {...(deleting.pending && { confirmLabel: 'Refuser' })} onClose={() => setDeleting(null)} onConfirm={() => run(removeAccount(deleting.id), deleting.pending ? 'Inscription refusée' : 'Compte supprimé')} />}
    </section>
    </div>
  )
}
