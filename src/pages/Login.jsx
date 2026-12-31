import { useId, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FormProvider, useForm } from 'react-hook-form'
import { Clock, LoaderCircle, LogOut } from 'lucide-react'
import SupnumLogo from '../components/common/SupnumLogo'
import PasswordForm from '../components/auth/PasswordForm'
import FormField from '../components/common/FormField'
import ThemeToggle from '../components/common/ThemeToggle'
import PasswordField from '../components/common/PasswordField'
import { useAuth } from '../context/AuthContext'
import { LEVELS, SPECIALTIES } from '../data/mockData'
import { strongPassword } from '../utils/password'
import { mode } from '../utils/remote'

function Screen({ title, text, children }) {
  return (
    <main className="page-in relative grid min-h-dvh place-items-center p-4">
      <ThemeToggle className="absolute! right-3 top-3" />
      <div className="w-full max-w-sm">
        <div className="mb-5 flex flex-col items-center text-center">
          <SupnumLogo size={176} className="size-[clamp(8rem,42vw,11rem)]" />
          <p className="mt-2 text-xl font-bold tracking-tight">OptiPlan</p>
        </div>
        <section className="panel p-5 sm:p-6">
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="mb-5 mt-1 text-muted">{text}</p>
          {children}
        </section>
      </div>
    </main>
  )
}

const LINK = 'inline-flex items-center whitespace-nowrap font-semibold text-secondary hover:underline pointer-coarse:min-h-11'

/** Connexion, ou création de l'administrateur au tout premier lancement. */
export default function Login() {
  const { needsSetup, setup, login } = useAuth()
  const [error, setError] = useState('')
  const { pathname } = useLocation()
  const form = useForm({ defaultValues: { name: '', email: '', password: '', confirm: '' } })
  const busy = form.formState.isSubmitting
  const submit = async (v) => {
    setError('')
    try { await (needsSetup ? setup(v) : login(v.email, v.password)) } catch (e) { setError(e.message) }
  }
  if (pathname === '/inscription') return <Register />
  return (
    <Screen title={needsSetup ? 'Créer le compte administrateur' : 'Connexion'}
      text={needsSetup ? 'Première utilisation : ce compte pourra ensuite créer ceux des enseignants et de la scolarité.' : 'Entrez votre e-mail et votre mot de passe.'}>
      <FormProvider {...form}>
        <form noValidate onSubmit={form.handleSubmit(submit)} className="grid grid-cols-2 gap-4">
          {needsSetup && <FormField full name="name" label="Nom complet" required autoComplete="name" />}
          <FormField full name="email" label="E-mail" type="email" required autoComplete="username" />
          <PasswordField fresh={needsSetup} name="password" label="Mot de passe" required hint={needsSetup ? 'Au moins 8 caractères' : undefined} />
          {needsSetup && <PasswordField fresh name="confirm" label="Confirmer le mot de passe" required rules={{ validate: (v, f) => v === f.password || 'Les deux mots de passe sont différents' }} />}
          {error && <p role="alert" className="col-span-2 rounded-lg bg-red-50 px-3 py-2 text-red-800">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary col-span-2 h-12">{busy && <LoaderCircle size={16} className="animate-spin" />}{needsSetup ? 'Créer mon compte' : 'Se connecter'}</button>
        </form>
      </FormProvider>
      {needsSetup ? <p className="mt-5 border-t border-line pt-4 text-center text-slate-700">Vous êtes étudiant ou enseignant ? <Link to="/inscription" className={LINK}>Créer un compte</Link></p> : <>
        <p className="mt-4 text-center text-sm text-muted">Mot de passe oublié ? L'administrateur peut vous en donner un nouveau.</p>
        <p className="mt-5 border-t border-line pt-4 text-center text-slate-700">Vous n'avez pas de compte ? <Link to="/inscription" className={LINK}>Créer un compte</Link></p>
      </>}
    </Screen>
  )
}

/** Inscription d'un étudiant ou d'un enseignant ; l'administrateur valide ensuite la demande. */
function Register() {
  const { register } = useAuth()
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  const form = useForm({ defaultValues: { role: '', name: '', email: '', level: '', specialty: '', password: '', confirm: '' } })
  const busy = form.formState.isSubmitting, student = form.watch('role') === 'etudiant'
  const submit = async ({ confirm: _confirm, ...v }) => {
    setError('')
    try { await register(v); setSent(v.email.trim().toLowerCase()) } catch (e) {
      if (e.status === 409) form.setError('email', { message: e.message }, { shouldFocus: true })
      else setError(e.message)
    }
  }
  if (sent) return (
    <Screen title="Demande envoyée" text="Votre compte n'est pas encore actif.">
      <p role="status" className="flex gap-3 rounded-lg bg-violet-50 px-3 py-3 text-slate-700"><Clock size={18} className="mt-0.5 shrink-0 text-secondary" /><span className="min-w-0">L'administrateur doit valider l'inscription de <strong className="break-all">{sent}</strong>. Vous pourrez ensuite vous connecter avec votre mot de passe.</span></p>
      {!mode.remote && <p className="mt-3 text-sm text-muted">Cette demande est enregistrée sur cet appareil seulement. L'administrateur doit la valider ici.</p>}
      <Link to="/" className="btn-primary mt-5 h-11 w-full">Retour à la connexion</Link>
    </Screen>
  )
  return (
    <Screen title="Créer un compte" text="L'administrateur validera votre demande avant votre première connexion.">
      <FormProvider {...form}>
        <form noValidate onSubmit={form.handleSubmit(submit)} className="grid grid-cols-2 gap-4">
          <FormField full name="role" label="Vous êtes" type="select" required options={[{ value: 'etudiant', label: 'Étudiant' }, { value: 'enseignant', label: 'Enseignant' }]} />
          {student && <>
            <FormField half name="level" label="Niveau" type="select" required options={LEVELS} />
            <FormField half name="specialty" label="Spécialité" type="select" required options={SPECIALTIES.map((s) => s.code)} />
          </>}
          <FormField full name="name" label="Nom complet" required maxLength={150} autoComplete="name" />
          <FormField full name="email" label="Adresse e-mail" type="email" required maxLength={190} autoComplete="username" />
          <PasswordField fresh name="password" label="Mot de passe" required hint="Au moins 8 caractères, avec des lettres et des chiffres" rules={{ validate: strongPassword }} />
          <PasswordField fresh name="confirm" label="Confirmer le mot de passe" required rules={{ validate: (v, f) => v === f.password || 'Les deux mots de passe sont différents' }} />
          {error && <p role="alert" className="col-span-2 rounded-lg bg-red-50 px-3 py-2 text-red-800">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary col-span-2 h-12">{busy && <LoaderCircle size={16} className="animate-spin" />}Envoyer ma demande</button>
        </form>
      </FormProvider>
      <p className="mt-4 text-center text-slate-700">Déjà un compte ? <Link to="/" className={LINK}>Se connecter</Link></p>
    </Screen>
  )
}

/** Première connexion avec un mot de passe provisoire. */
export function FirstPassword() {
  const { user, logout } = useAuth()
  const id = useId()
  return (
    <Screen title={`Bienvenue, ${user.name}`} text="Votre mot de passe est provisoire. Choisissez le vôtre pour continuer.">
      <PasswordForm id={id} />
      <button type="submit" form={id} className="btn-primary mt-5 h-11 w-full">Enregistrer et continuer</button>
      <button type="button" onClick={logout} className="btn mt-2 w-full text-slate-600 hover:bg-slate-100"><LogOut size={16} />Se déconnecter</button>
    </Screen>
  )
}
