import { useEffect, useState } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'

/**
 * Liaison avec l'API (server/). mode.remote est décidé une fois au démarrage :
 * vrai si une base MySQL est configurée, sinon les données restent dans le navigateur.
 * Les pages n'ont pas à le savoir : chaque changement d'état est comparé à la dernière version
 * connue du serveur, et seules les lignes modifiées sont envoyées.
 */
export const mode = { remote: false }

export async function api(route, body) {
  let res
  try {
    res = await fetch(`/api/${route}`, { method: body ? 'POST' : 'GET', credentials: 'same-origin', ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) })
  } catch { throw new Error('Connexion au serveur impossible. Vérifiez votre réseau.') }
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw Object.assign(new Error(data?.error ?? 'Le serveur ne répond pas correctement'), { status: res.status })
  return data
}

/** Renvoie true (serveur), false (navigateur), ou lève une erreur si la base configurée ne répond pas. */
export async function detect() {
  let data = null
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(15000) })
    data = await res.json()
  } catch { /* pas d'API */ }
  if (data?.app !== 'optiplan') {
    // L'API répondait auparavant : ne pas repasser en silence aux données du navigateur
    if (localStorage.getItem('optiplan:auth:serveur')) throw new Error('Connexion au serveur impossible. Vérifiez votre réseau.')
    return false
  }
  if (data.configured && data.error) throw new Error(data.error)
  if (data.configured) localStorage.setItem('optiplan:auth:serveur', '1')
  else localStorage.removeItem('optiplan:auth:serveur')
  return (mode.remote = data.configured)
}

const NAMES = ['teachers', 'rooms', 'groups', 'periods', 'students', 'subjects', 'sessions', 'homework', 'activities', 'realised', 'progress', 'imports']
let base = {}      // dernière version connue du serveur
let start = {}     // état de départ de l'interface, s'il diffère du serveur
let current = {}
let timer, busy = false, silent = new Set()
const setters = {}
let onProblem = () => {}
export const onSyncError = (f) => { onProblem = f }

const rows = (name, v) => new Map(name === 'imports' ? [['imports', { id: 'imports', value: v }]] : Array.isArray(v) ? v.map((x) => [x.id, x]) : Object.entries(v ?? {}).map(([id, value]) => [id, { id, value }]))
function diff(name) {
  const a = rows(name, base[name]), b = rows(name, current[name])
  const upsert = [...b.values()].filter((x) => JSON.stringify(a.get(x.id)) !== JSON.stringify(x)), gone = [...a.keys()].filter((id) => !b.has(id))
  return upsert.length || gone.length ? { upsert, delete: gone } : null
}

/** Charge les données de l'utilisateur. `ignored` : collections que son rôle ne peut pas écrire. */
export async function load(ignored = []) {
  base = await api('data')
  start = {}; current = {}; silent = new Set(ignored)
  return base
}
/** Remplace l'état de départ ; la différence avec le serveur sera envoyée. */
export const startWith = (data) => { start = data }
export const serverData = () => base

async function flush() {
  if (busy) { timer = setTimeout(flush, 100); return }
  const sent = {}, changes = {}
  for (const n of NAMES) { if (current[n] === undefined || silent.has(n)) continue; const d = diff(n); if (d) { changes[n] = d; sent[n] = current[n] } }
  if (!Object.keys(changes).length) return
  busy = true
  try { await api('sync', { changes }); base = { ...base, ...sent } } catch (e) {
    onProblem(e)
    if (e.status === 401) return location.reload()
    // Refusé : l'écran revient à ce qui est réellement enregistré. Réseau coupé : nouvel essai.
    if (e.status) await refresh(true).catch(() => {})
    else timer = setTimeout(flush, 5000)
  } finally { busy = false }
}

/** Reprend les données du serveur, par exemple les changements faits par d'autres personnes. */
export async function refresh(force) {
  const dirty = () => busy || NAMES.some((n) => current[n] !== undefined && !silent.has(n) && diff(n))
  if (!force && dirty()) return
  const next = await api('data')
  if (!force && dirty()) return // modifié pendant le chargement
  for (const n of NAMES) if (setters[n] && JSON.stringify(next[n]) !== JSON.stringify(base[n]) || force) setters[n]?.(next[n])
  base = next
}

function useServer(name) {
  const [value, setValue] = useState(() => start[name] ?? base[name])
  useEffect(() => { setters[name] = setValue; return () => { delete setters[name]; delete current[name] } }, [name])
  useEffect(() => { current[name] = value; clearTimeout(timer); timer = setTimeout(flush, 60) }, [name, value])
  return [value, setValue]
}

/** État enregistré : dans MySQL si le serveur est configuré, sinon dans le navigateur. */
export const useStore = (name, initial, migrate) => (mode.remote ? useServer(name) : useLocalStorage(name, initial, migrate)) // eslint-disable-line react-hooks/rules-of-hooks
