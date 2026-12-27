import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

/** useState conservé jusqu'à la fermeture de l'onglet, par compte : les filtres restent en revenant sur une page. */
export function useSessionState(name, initial, restore = (v) => v) {
  const { user } = useAuth()
  const key = `optiplan:vue:${user.id}:${name}`
  const [value, setValue] = useState(() => {
    try {
      const raw = sessionStorage.getItem(key)
      if (raw !== null) return restore(JSON.parse(raw))
    } catch { /* absent ou illisible */ }
    return initial
  })
  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(value)) } catch { /* stockage indisponible */ } }, [key, value])
  return [value, setValue]
}
