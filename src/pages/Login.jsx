import { useId, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { FormProvider, useForm } from 'react-hook-form'
import { CircleAlert, CircleCheck, GraduationCap, Hourglass, LoaderCircle, LogOut, Presentation, ShieldCheck } from 'lucide-react'
import AuthScreen from '../components/auth/AuthScreen'
import PasswordForm from '../components/auth/PasswordForm'
import PasswordRules from '../components/auth/PasswordRules'
import FormField from '../components/common/FormField'
import PasswordField from '../components/common/PasswordField'
import { useAuth } from '../context/AuthContext'
import { LEVELS, SPECIALTIES } from '../data/mockData'
import { strongPassword } from '../utils/password'
import { mode } from '../utils/remote'

const LINK = 'inline-flex items-center whitespace-nowrap font-semibold text-secondary hover:underline pointer-coarse:min-h-11'
const LIVE = { mode: 'onTouched' } // contrôle en quittant un champ, puis à chaque frappe
const same = { validate: (v, f) => v === f.password || 'Les deux mots de passe sont différents' }

function Notice({ tone = 'blue', icon: Icon, title, children, ...rest }) {
  const tones = { blue: 'bg-accent-50 text-accent-800', amber: 'bg-amber-50 text-amber-900', red: 'bg-red-50 text-red-800', green: 'bg-green-50 text-green-900' }
  return <div className={`col-span-2 flex gap-3 rounded-lg px-3.5 py-3 ${tones[tone]}`} {...rest}><Icon size={19} className="mt-0.5 shrink-0" /><div className="min-w-0 wrap-break-word">{title && <p className="font-semibold">{title}</p>}{children}</div></div>
}
const Submit = ({ busy, children }) => <button type="submit" disabled={busy} className="btn-primary col-span-2 h-12">{busy && <LoaderCircle size={17} className="animate-spin" />}{children}</button>

/**
 * Écrans affichés sans connexion. La création du premier administrateur a sa propre adresse (/configuration)
 * et n'est ouverte que si aucun administrateur n'existe : le serveur le vérifie aussi.
 */
export default function Login() {
  const { pathname } = useLocation()
  const { needsSetup } = useAuth()
  if (pathname === '/inscription') return <Register />
  if (pathname === '/configuration') return needsSetup ? <Setup /> : <Navigate to="/" replace />
  return <SignIn />
}

function SignIn() {
  const { needsSetup, login } = useAuth()
  const { state } = useLocation()
  const [error, setError] = useState('')
  const form = useForm({ ...LIVE, defaultValues: { email: state?.email ?? '', password: '' } })
  const submit = async (v) => {
    setError('')
    try { await login(v.email, v.password) } catch (e) { setError(e.message) }
  }
  const waiting = /validation/.test(error)
  return (
    <AuthScreen title="Connexion">
      <FormProvider {...form}>
        <form noValidate onSubmit={form.handleSubmit(submit)} className="grid grid-cols-2 gap-4">
          <FormField full name="email" label="E-mail" type="email" inputMode="email" autoCapitalize="none" required autoComplete="username" />
          <PasswordField name="password" label="Mot de passe" required />
          {error && (waiting ? <Notice role="alert" tone="amber" icon={Hourglass} title="Inscription en attente">{error} Réessayez plus tard ou contactez la scolarité.</Notice> : <Notice role="alert" tone="red" icon={CircleAlert}>{error}</Notice>)}
          <Submit busy={form.formState.isSubmitting}>Se connecter</Submit>
        </form>
      </FormProvider>
      <p className="mt-4 text-center text-slate-700">Vous n'avez pas de compte ? <Link to="/inscription" className={LINK}>Créer un compte</Link></p>
      <p className="mt-1 text-center text-sm text-muted">Mot de passe oublié ? L'administrateur peut vous en donner un nouveau.</p>
      {needsSetup && <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-4 text-sm text-muted"><ShieldCheck size={17} className="shrink-0" /><p className="min-w-0 flex-1 basis-40">{mode.remote ? 'Aucun administrateur n’existe encore.' : 'Aucun administrateur sur cet appareil.'}</p><Link to="/configuration" className={LINK}>Première configuration</Link></div>}
    </AuthScreen>
  )
}

/** Création du tout premier administrateur. */
function Setup() {
  const { setup } = useAuth()
  const [error, setError] = useState('')
  const form = useForm({ ...LIVE, defaultValues: { name: '', email: '', password: '', confirm: '' } })
  const submit = async (v) => {
    setError('')
    try { await setup(v) } catch (e) { setError(e.message) }
  }
  return (
    <AuthScreen title="Première configuration" text="Ce compte administrateur gère les données et valide les inscriptions. Il ne peut être créé qu'une fois.">
      <FormProvider {...form}>
        <form noValidate onSubmit={form.handleSubmit(submit)} className="grid grid-cols-2 gap-4">
          <FormField full name="name" label="Nom complet" required autoComplete="name" />
          <FormField full name="email" label="E-mail" type="email" inputMode="email" autoCapitalize="none" required autoComplete="username" />
          <PasswordField fresh name="password" label="Mot de passe" required hint="Au moins 8 caractères" />
          <PasswordField fresh name="confirm" label="Confirmer le mot de passe" required rules={same} />
          {error && <Notice role="alert" tone="red" icon={CircleAlert}>{error}</Notice>}
          <Submit busy={form.formState.isSubmitting}>Créer le compte administrateur</Submit>
        </form>
      </FormProvider>
      <p className="mt-3 text-center"><Link to="/" className={LINK}>Retour à la connexion</Link></p>
    </AuthScreen>
  )
}

const WHO = [['etudiant', 'Étudiant', 'Mon emploi du temps et mes devoirs', GraduationCap], ['enseignant', 'Enseignant', 'Mes séances et mes matières', Presentation]]

/** Inscription d'un étudiant ou d'un enseignant ; l'administrateur valide ensuite la demande. */
function Register() {
  const { register } = useAuth()
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  const form = useForm({ ...LIVE, defaultValues: { role: '', name: '', email: '', level: '', specialty: '', password: '', confirm: '' } })
  const { errors, isSubmitting } = form.formState
  const role = form.watch('role'), level = form.watch('level')
  const submit = async ({ confirm: _confirm, ...v }) => {
    setError('')
    try { await register(v); setSent(v.email.trim().toLowerCase()) } catch (e) {
      if (e.status === 409) form.setError('email', { message: e.message }, { shouldFocus: true })
      else setError(e.message)
    }
  }
  if (sent) return (
    <AuthScreen title="Demande envoyée">
      <Notice role="status" tone="green" icon={CircleCheck} title="Votre inscription est enregistrée"><span className="break-all">{sent}</span></Notice>
      <ol className="mt-5 space-y-3">
        {['L’administrateur vérifie votre demande.', 'Il valide votre compte.', 'Vous vous connectez avec le mot de passe choisi.'].map((t, i) => <li key={t} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-100 text-sm font-bold text-accent-800">{i + 1}</span>{t}</li>)}
      </ol>
      {!mode.remote && <p className="mt-4 text-sm text-muted">Cette demande est enregistrée sur cet appareil seulement. L'administrateur doit la valider ici.</p>}
      <Link to="/" state={{ email: sent }} className="btn-primary mt-6 h-12 w-full">Retour à la connexion</Link>
    </AuthScreen>
  )
  return (
    <AuthScreen title="Créer un compte">
      <FormProvider {...form}>
        <form noValidate onSubmit={form.handleSubmit(submit)} className="grid grid-cols-2 gap-4">
          <fieldset className="col-span-2 min-w-0">
            <legend className="label">Vous êtes<span className="text-danger"> *</span></legend>
            <div className="grid grid-cols-2 gap-3">
              {WHO.map(([value, label, text, Icon]) => (
                <label key={value} className={`flex min-w-0 cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-secondary ${role === value ? 'border-secondary bg-accent-50 ring-1 ring-secondary' : errors.role ? 'border-danger' : 'border-slate-300 hover:bg-slate-50'}`}>
                  <input type="radio" value={value} className="sr-only" aria-describedby={errors.role ? 'role-m' : undefined} {...form.register('role', { required: 'Choisissez Étudiant ou Enseignant' })} />
                  <Icon size={22} className={role === value ? 'text-secondary' : 'text-slate-500'} /><span className="font-semibold">{label}</span><span className="text-sm leading-snug text-muted">{text}</span>
                </label>
              ))}
            </div>
            {errors.role && <p id="role-m" className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger"><CircleAlert size={15} className="mt-0.5 shrink-0" />{errors.role.message}</p>}
          </fieldset>
          {role && <>
            {role === 'etudiant' && <>
              <FormField half name="level" label="Niveau" type="select" required placeholder="Choisir" options={LEVELS} />
              <FormField half name="specialty" label="Spécialité" type="select" required placeholder={level ? 'Choisir' : 'Niveau d’abord'} disabled={!level} options={SPECIALTIES.map((s) => ({ value: s.code, label: s.code }))} hint={SPECIALTIES.find((s) => s.code === form.watch('specialty'))?.name} />
            </>}
            <FormField full name="name" label="Nom complet" required maxLength={150} autoComplete="name" hint={role === 'enseignant' ? 'Comme sur l’emploi du temps, pour relier votre compte à vos séances' : undefined} />
            <FormField full name="email" label="Adresse e-mail" type="email" inputMode="email" autoCapitalize="none" required maxLength={190} autoComplete="username" />
            <PasswordField fresh name="password" label="Mot de passe" required rules={{ validate: strongPassword, deps: ['confirm'] }} />
            <PasswordRules value={form.watch('password')} />
            <PasswordField fresh name="confirm" label="Confirmer le mot de passe" required rules={same} />
          </>}
          {error && <Notice role="alert" tone="red" icon={CircleAlert}>{error}</Notice>}
          <Submit busy={isSubmitting}>Envoyer ma demande</Submit>
        </form>
      </FormProvider>
      <p className="mt-3 text-center text-slate-700">Déjà un compte ? <Link to="/" className={LINK}>Se connecter</Link></p>
    </AuthScreen>
  )
}

/** Première connexion avec un mot de passe provisoire. */
export function FirstPassword() {
  const { user, logout } = useAuth()
  const id = useId()
  return (
    <AuthScreen title={`Bienvenue, ${user.name}`} text="Votre mot de passe est provisoire. Choisissez le vôtre pour continuer.">
      <PasswordForm id={id} />
      <button type="submit" form={id} className="btn-primary mt-5 h-12 w-full">Enregistrer et continuer</button>
      <button type="button" onClick={logout} className="btn mt-2 w-full text-slate-600 hover:bg-slate-100"><LogOut size={16} />Se déconnecter</button>
    </AuthScreen>
  )
}
