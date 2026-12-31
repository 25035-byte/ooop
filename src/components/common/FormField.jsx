import { useId } from 'react'
import { CircleAlert } from 'lucide-react'
import { useFormContext } from 'react-hook-form'

export const asList = (v) => (Array.isArray(v) ? v : v ? [v] : [])

const REQ = 'Ce champ est obligatoire'

/** Champ relié à React Hook Form : text, number, email, select, checkboxes (chips : version compacte), textarea. */
export default function FormField({ name, label, type = 'text', options = [], required, rules = {}, hint, full, half, placeholder, all, empty, chips, ...rest }) {
  const { register, setValue, watch, formState: { errors } } = useFormContext()
  const id = useId()
  const error = errors[name]
  const reg = register(name, {
    ...(required && type !== 'checkboxes' && { required: REQ, validate: (v) => typeof v !== 'string' || v.trim() !== '' || REQ }),
    ...(type === 'number' && { valueAsNumber: true, ...(required && { validate: (v) => (v != null && !Number.isNaN(v)) || REQ }) }),
    ...(type === 'email' && { pattern: { value: /^\S+@\S+\.\S+$/, message: 'Adresse e-mail invalide' } }),
    ...rules,
  })
  const a11y = { id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-m` : undefined }
  const cls = `field ${error ? 'field-error' : ''}`
  const opts = options.map((o) => (typeof o === 'object' ? o : { value: o, label: o }))
  const allChecked = all && opts.every((o) => asList(watch(name)).includes(o.value))
  const Label = type === 'checkboxes' ? 'span' : 'label'

  return (
    <div className={full ? 'col-span-2' : half ? '' : 'col-span-2 sm:col-span-1'} {...(type === 'checkboxes' && { role: 'group', 'aria-label': label })}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Label className="label" {...(Label === 'label' && { htmlFor: id })}>{label}{required && <span className="text-danger"> *</span>}</Label>
        {all && opts.length > 1 && <button type="button" className="text-sm font-medium text-secondary hover:underline pointer-coarse:min-h-11" onClick={() => setValue(name, allChecked ? [] : opts.map((o) => o.value), { shouldDirty: true, shouldValidate: true })}>{allChecked ? 'Tout décocher' : all}</button>}
      </div>
      {type === 'select' ? (
        <select {...reg} {...a11y} {...rest} className={cls}>
          <option value="">{placeholder ?? 'Sélectionner…'}</option>
          {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : type === 'checkboxes' ? (
        <div className={chips ? 'flex flex-wrap gap-2' : 'grid gap-x-4 gap-y-2 sm:grid-cols-2'}>
          {!opts.length && <p className="text-muted sm:col-span-2">{empty}</p>}
          {opts.map((o) => (
            <label key={o.value} className={chips ? 'flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-2.5 py-1.5 font-medium has-checked:border-secondary has-checked:bg-accent-50 has-checked:text-secondary pointer-coarse:min-h-11' : 'flex items-center gap-2.5 py-1 pointer-coarse:min-h-11'}><input type="checkbox" value={o.value} {...reg} className="size-4.5 shrink-0 accent-brand" />{o.label}</label>
          ))}
        </div>
      ) : type === 'textarea' ? (
        <textarea rows={2} {...reg} {...a11y} {...rest} placeholder={placeholder} className={`${cls} h-auto py-2`} />
      ) : (
        <input type={type} step={type === 'number' ? 'any' : undefined} {...reg} {...a11y} {...rest} placeholder={placeholder} className={cls} />
      )}
      {(error || hint) && <p id={`${id}-m`} className={`mt-1.5 flex items-start gap-1.5 text-sm ${error ? 'font-medium text-danger' : 'text-muted'}`}>{error && <CircleAlert size={15} className="mt-0.5 shrink-0" />}{error?.message || hint}</p>}
    </div>
  )
}
