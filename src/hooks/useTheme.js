import { useSyncExternalStore } from 'react'

// Thème clair / sombre : suit l'appareil tant que l'utilisateur n'a pas choisi.
// index.html applique la même règle avant l'affichage pour éviter un flash blanc.
const KEY = 'optiplan:auth:theme' // préfixe auth: conservé par « Réinitialiser la démo »
const media = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set()
let choice = null
try { choice = localStorage.getItem(KEY) } catch { /* stockage indisponible */ }

const isDark = () => (choice ? choice === 'dark' : media.matches)
function apply() {
  document.documentElement.classList.toggle('dark', isDark())
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark() ? '#151a2d' : '#ffffff')
  listeners.forEach((l) => l())
}
media.addEventListener('change', apply)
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
