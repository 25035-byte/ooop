import { FormProvider, useForm } from 'react-hook-form'
import { useAuth } from '../../context/AuthContext'
import PasswordField from '../common/PasswordField'

/** Changement de son propre mot de passe. */
export default function PasswordForm({ id, onDone }) {
  const { changePassword } = useAuth()
  const form = useForm({ defaultValues: { current: '', next: '', confirm: '' } })
  const submit = async ({ current, next }) => {
    try { await changePassword(current, next); onDone?.() } catch (e) { form.setError('current', { message: e.message }) }
  }
  return (
    <FormProvider {...form}>
      <form id={id} noValidate onSubmit={form.handleSubmit(submit)} className="grid grid-cols-2 gap-4">
        <PasswordField name="current" label="Mot de passe actuel" required />
        <PasswordField fresh name="next" label="Nouveau mot de passe" required hint="Au moins 8 caractères" rules={{ validate: (v, f) => v !== f.current || "Choisissez un mot de passe différent de l'actuel" }} />
        <PasswordField fresh name="confirm" label="Confirmer le nouveau mot de passe" required rules={{ validate: (v, f) => v === f.next || 'Les deux mots de passe sont différents' }} />
      </form>
    </FormProvider>
  )
}
