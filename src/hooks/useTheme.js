import { useSyncExternalStore } from 'react'

// Thème blanc par défaut ; le mode sombre ne s'active que si l'utilisateur le choisit.
// index.html applique la même règle avant l'affichage pour éviter un flash blanc.
const KEY = 'optiplan:auth:mode' // préfixe auth: conservé par « Réinitialiser la démo »
const listeners = new Set()
let choice = null
try { choice = localStorage.getItem(KEY) } catch { /* stockage indisponible */ }

const isDark = () => choice === 'dark'
function apply() {
  document.documentElement.classList.toggle('dark', isDark())
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark() ? '#131a2d' : '#ffffff')
  listeners.forEach((l) => l())
}
apply()

export function useTheme() {
  const dark = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, isDark)
  const toggle = () => {
    choice = isDark() ? 'light' : 'dark'
    try { localStorage.setItem(KEY, choice) } catch { /* stockage indisponible */ }
    apply()
  }
  return { dark, toggle, label: dark ? 'Mode clair' : 'Mode sombre' }
}
