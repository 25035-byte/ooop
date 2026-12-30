import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { checkPassword, hashPassword } from '../utils/password'
import { api, load, mode } from '../utils/remote'
import { isStaff } from '../utils/access'
import { uid } from '../utils/scheduling'

/**
 * Comptes et connexion, en deux versions aux fonctions identiques :
 * - RemoteAuth : comptes dans MySQL, vérifiés par le serveur (server/auth.js) ;
 * - LocalAuth : comptes dans ce navigateur, quand aucune base n'est configurée.
 */
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export const ROLES = {
  admin: { label: 'Administrateur', tone: 'blue', text: 'Accès complet et gestion des comptes' },
  scolarite: { label: 'Scolarité', tone: 'green', text: 'Gère toutes les données et les emplois du temps' },
  enseignant: { label: 'Enseignant', tone: 'orange', text: 'Voit son emploi du temps, note ses séances (1 / 0) et règle ses disponibilités' },
  etudiant: { label: 'Étudiant', tone: 'gray', text: 'Voit son emploi du temps et ses devoirs, et ajoute ses devoirs personnels' },
}
const clean = (email) => email.trim().toLowerCase()

export const AuthProvider = (props) => (mode.remote ? <RemoteAuth {...props} /> : <LocalAuth {...props} />)

function RemoteAuth({ children }) {
  const [state, setState] = useState(null) // { user, accounts, needsSetup }
  const [error, setError] = useState('')
  const open = useCallback(async (session) => {
    if (session.user && !session.user.temporary) await load(isStaff(session.user) ? [] : ['rooms', 'groups', 'periods', 'students', 'subjects', 'sessions', 'activities', 'imports', ...(session.user.role === 'etudiant' ? ['teachers', 'realised'] : [])])
    setState(session)
  }, [])
  useEffect(() => { api('session').then(open).catch((e) => setError(e.message)) }, [open])
  if (error) throw new Error(error)
  if (!state) return null
  const { user, accounts, needsSetup } = state
  // Nouvelles inscriptions : relues par l'administrateur quand il ouvre la page Comptes
  const refreshAccounts = async () => { const next = await api('session'); if (next.user?.id === user.id) setState((s) => ({ ...s, accounts: next.accounts })) }
  const enter = (route) => async (body) => { await api(route, body); await open(await api('session')) }
  const manage = async (action, body) => setState(await api(`accounts/${action}`, body))
  const clean = (email) => email.trim().toLowerCase()
  return (
    <Ctx.Provider value={{
      accounts, user, needsSetup, refreshAccounts, register: (data) => api('register', data), setup: enter('setup'), login: (email, password) => enter('login')({ email, password }),
      logout: async () => { await api('logout', {}).catch(() => {}); setState({ user: null, accounts: [], needsSetup: false }) },
      saveAccount: (data) => manage('save', data), setActive: (id, active) => manage('active', { id, active }), removeAccount: (id) => manage('remove', { id }),
      changePassword: async (current, next) => { await api('password', { current, next }); if (user.temporary) await open(await api('session')) },
      emailTaken: (email, id) => accounts.some((a) => a.id !== id && a.email === clean(email)),
      isLastAdmin: (id) => !accounts.some((a) => a.id !== id && a.role === 'admin' && a.active),
    }}>{children}</Ctx.Provider>
  )
}

function LocalAuth({ children }) {
  const [accounts, setAccounts] = useLocalStorage('auth:accounts', [])
  const [sessionId, setSessionId] = useLocalStorage('auth:session', null)
  const user = useMemo(() => accounts.find((a) => a.id === sessionId && a.active) ?? null, [accounts, sessionId])

  // Une inscription peut précéder la création de l'administrateur
  const hasAdmin = accounts.some((a) => a.role === 'admin')
  const patch = (id, data) => setAccounts((l) => l.map((a) => (a.id === id ? { ...a, ...data } : a)))
  const isLastAdmin = (id) => !accounts.some((a) => a.id !== id && a.role === 'admin' && a.active)
  const emailTaken = (email, id) => accounts.some((a) => a.id !== id && a.email === clean(email))
  const needAdmin = () => { if (user?.role !== 'admin') throw new Error("Réservé à l'administrateur") }

  /** Premier lancement : création du compte administrateur. */
  const setup = async ({ name, email, password }) => {
    if (hasAdmin) throw new Error('Un administrateur existe déjà')
    if (emailTaken(email)) throw new Error('Cette adresse e-mail est déjà utilisée')
    const account = { id: uid('u'), name: name.trim(), email: clean(email), role: 'admin', teacherId: '', active: true, temporary: false, ...(await hashPassword(password)) }
    setAccounts((l) => [...l, account])
    setSessionId(account.id)
  }

  const login = async (email, password) => {
    const account = accounts.find((a) => a.email === clean(email))
    if (!account || !(await checkPassword(password, account))) throw new Error('E-mail ou mot de passe incorrect')
    if (account.pending) throw new Error("Votre inscription attend la validation de l'administrateur.")
    if (!account.active) throw new Error("Ce compte est désactivé. Contactez l'administrateur.")
    setSessionId(account.id)
  }
  const logout = () => setSessionId(null)

  /** Inscription : compte inactif jusqu'à la validation. */
  const register = async ({ name, email, role, level, specialty, password }) => {
    if (!['etudiant', 'enseignant'].includes(role)) throw new Error('Choisissez Étudiant ou Enseignant')
    if (emailTaken(email)) throw Object.assign(new Error('Cette adresse e-mail est déjà utilisée'), { status: 409 })
    const student = role === 'etudiant', secret = await hashPassword(password)
    setAccounts((l) => [...l, { id: uid('u'), name: name.trim(), email: clean(email), role, teacherId: '', level: student ? level : '', specialty: student ? specialty : '', groupIds: [], active: false, pending: true, temporary: false, ...secret }])
  }

  /** Crée ou modifie un compte ; `password` (facultatif en modification) est provisoire. */
  const saveAccount = async ({ id, name, email, role, teacherId, level, specialty, groupIds, password }) => {
    needAdmin()
    const data = {
      name: name.trim(), email: clean(email), role, teacherId: role === 'enseignant' ? teacherId : '',
      ...(role === 'etudiant' ? { level, specialty, groupIds: groupIds ?? [] } : { level: '', specialty: '', groupIds: [] }),
      ...(password && { ...(await hashPassword(password)), temporary: id !== user.id }),
    }
    if (id) patch(id, { ...data, ...(accounts.find((a) => a.id === id)?.pending && { active: true, pending: false }) })
    else setAccounts((l) => [...l, { id: uid('u'), active: true, ...data }])
  }
  const setActive = async (id, active) => { needAdmin(); if (active || !isLastAdmin(id)) patch(id, { active }) }
  const removeAccount = async (id) => { needAdmin(); if (id !== user.id && !isLastAdmin(id)) setAccounts((l) => l.filter((a) => a.id !== id)) }

  const changePassword = async (current, next) => {
    if (!(await checkPassword(current, user))) throw new Error('Le mot de passe actuel est incorrect')
    patch(user.id, { ...(await hashPassword(next)), temporary: false })
  }

  return (
    <Ctx.Provider value={{ accounts, user, needsSetup: !hasAdmin, refreshAccounts: async () => {}, register, setup, login, logout, saveAccount, setActive, removeAccount, changePassword, emailTaken, isLastAdmin }}>
      {children}
    </Ctx.Provider>
  )
}
