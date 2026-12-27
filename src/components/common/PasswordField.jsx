import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { PASSWORD_RULE } from '../../utils/password'
import FormField from './FormField'

/** Champ mot de passe avec affichage à la demande. `fresh` : nouveau mot de passe, longueur contrôlée. */
export default function PasswordField({ fresh, rules, ...rest }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative col-span-2">
      <FormField full type={show ? 'text' : 'password'} autoComplete={fresh ? 'new-password' : 'current-password'} rules={{ ...(fresh && PASSWORD_RULE), ...rules }} {...rest} />
      <button type="button" className="absolute right-0 top-0 flex items-center gap-1 text-[13px] font-medium text-secondary hover:underline pointer-coarse:-top-2 pointer-coarse:py-2" onClick={() => setShow(!show)}>
        {show ? <EyeOff size={14} /> : <Eye size={14} />}{show ? 'Masquer' : 'Afficher'}
      </button>
    </div>
  )
}
