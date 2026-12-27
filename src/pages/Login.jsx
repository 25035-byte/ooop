import { useId, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { LoaderCircle, LogOut } from 'lucide-react'
import logo from '../assets/logo-supnum.png'
import PasswordForm from '../components/auth/PasswordForm'
import FormField from '../components/common/FormField'
import ThemeToggle from '../components/common/ThemeToggle'
import PasswordField from '../components/common/PasswordField'
import { useAuth } from '../context/AuthContext'

function Screen({ title, text, children }) {
  return (
    <main className="page-in relative grid min-h-dvh place-items-center p-4">
      <ThemeToggle className="absolute! right-3 top-3" />
      <div className="w-full max-w-sm">
        <div className="mb-5 flex flex-col items-center text-center">
          <img src={logo} alt="SupNum, Institut Supérieur du Numérique" width="112" height="112" className="size-28" />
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

/** Connexion, ou création de l'administrateur au tout premier lancement. */
export default function Login() {
  const { needsSetup, setup, login } = useAuth()
  const [error, setError] = useState('')
  const form = useForm({ defaultValues: { name: '', email: '', password: '', confirm: '' } })
  const busy = form.formState.isSubmitting
  const submit = async (v) => {
    setError('')
    try { await (needsSetup ? setup(v) : login(v.email, v.password)) } catch (e) { setError(e.message) }
  }
  return (
    <Screen title={needsSetup ? 'Créer le compte administrateur' : 'Connexion'}
      text={needsSetup ? 'Première utilisation : ce compte pourra ensuite créer ceux des enseignants et de la scolarité.' : 'Utilisez le compte donné par votre administrateur.'}>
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
      {!needsSetup && <p className="mt-4 text-center text-sm text-muted">Mot de passe oublié ? L'administrateur peut vous en donner un nouveau.</p>}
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
