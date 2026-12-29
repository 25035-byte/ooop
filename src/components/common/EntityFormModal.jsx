import { useId } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import FormField, { asList } from './FormField'
import Modal from './Modal'

/**
 * Formulaire générique d'ajout / modification décrit par une liste de champs.
 * options, hint, label et when (champ affiché ou non) peuvent dépendre des valeurs saisies ; effect(valeur, form) s'exécute quand le champ change.
 */
export default function EntityFormModal({ title, fields, defaults, onSubmit, onClose }) {
  const form = useForm({ defaultValues: defaults })
  const id = useId()
  const values = form.watch()
  const read = (x) => (typeof x === 'function' ? x(values) : x)
  // Une seule case dans la liste : le navigateur ne renvoie pas de tableau
  const boxes = new Set(fields.filter((f) => f.type === 'checkboxes').map((f) => f.name))
  const clean = (k, x) => (boxes.has(k) ? asList(x) : typeof x === 'string' ? x.trim() : Number.isNaN(x) ? null : x)
  return (
    <Modal title={title} onClose={onClose} dirty={form.formState.isDirty} footer={(close) => <>
      <button type="button" className="btn-outline" onClick={close}>Annuler</button>
      <button type="submit" form={id} className="btn-primary">Enregistrer</button>
    </>}>
      <FormProvider {...form}>
        <form id={id} noValidate onSubmit={form.handleSubmit((v) => {
          onSubmit(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(k, x)])))
        })} className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-4">
          {fields.filter((f) => !f.when || f.when(values)).map(({ effect, options, rules, when: _when, label, hint, ...f }) => <FormField key={f.name} {...f} label={read(label)} hint={read(hint)} options={read(options)} rules={effect ? { ...rules, onChange: (e) => effect(e.target.value, form) } : rules} />)}
        </form>
      </FormProvider>
    </Modal>
  )
}
