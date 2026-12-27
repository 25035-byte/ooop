import { useId } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import FormField from './FormField'
import Modal from './Modal'

/** Formulaire générique d'ajout / modification décrit par une liste de champs. */
export default function EntityFormModal({ title, fields, defaults, onSubmit, onClose }) {
  const form = useForm({ defaultValues: defaults })
  const id = useId()
  return (
    <Modal title={title} onClose={onClose} dirty={form.formState.isDirty} footer={(close) => <>
      <button type="button" className="btn-outline" onClick={close}>Annuler</button>
      <button type="submit" form={id} className="btn-primary">Enregistrer</button>
    </>}>
      <FormProvider {...form}>
        <form id={id} noValidate onSubmit={form.handleSubmit((v) => {
          onSubmit(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'string' ? x.trim() : x])))
        })} className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-4">
          {fields.map((f) => <FormField key={f.name} {...f} />)}
        </form>
      </FormProvider>
    </Modal>
  )
}
