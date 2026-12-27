import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'

export default function ThemeToggle({ className = '' }) {
  const { dark, toggle, label } = useTheme()
  return <button type="button" className={`btn-icon ${className}`} onClick={toggle} title={label} aria-label={label}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
}
