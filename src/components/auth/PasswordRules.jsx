import { Check, Circle } from 'lucide-react'

const RULES = [['8 caractères', (v) => v.length >= 8], ['une lettre', (v) => /\p{L}/u.test(v)], ['un chiffre', (v) => /\d/.test(v)]]

/** Règles du mot de passe, cochées pendant la saisie. */
export default function PasswordRules({ value }) {
  return (
    <ul aria-label="Règles du mot de passe" className="col-span-2 -mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {RULES.map(([label, test]) => { const ok = test(value); return <li key={label} className={`flex items-center gap-1.5 ${ok ? 'font-medium text-green-800' : 'text-muted'}`}>{ok ? <Check size={15} /> : <Circle size={13} />}{label}<span className="sr-only">{ok ? ' : respecté' : ' : à compléter'}</span></li> })}
    </ul>
  )
}
