import { useEffect, useState } from 'react'

const PREFIX = 'optiplan:'

/** Efface les données de démonstration. Les comptes et la connexion (auth:) sont conservés. */
export function clearStorage() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX) && !k.startsWith(`${PREFIX}auth:`)).forEach((k) => localStorage.removeItem(k))
  } catch { /* stockage indisponible */ }
}

/** useState persistant ; `migrate` met à niveau une valeur déjà enregistrée. Si le stockage est indisponible, l'état reste en mémoire. */
export function useLocalStorage(key, initial, migrate = (v) => v) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(PREFIX + key)
      if (raw !== null) return migrate(JSON.parse(raw))
    } catch { /* valeur absente ou illisible */ }
    return typeof initial === 'function' ? initial() : initial
  })
  useEffect(() => {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)) } catch { /* quota ou accès refusé */ }
  }, [key, value])
  return [value, setValue]
}
