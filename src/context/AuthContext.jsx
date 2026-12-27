import { createContext, useContext, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { checkPassword, hashPassword } from '../utils/password'
import { uid } from '../utils/scheduling'

/**
 * Comptes et connexion. Version locale : comptes enregistrés dans ce navigateur.
 * Pour une vraie sécurité partagée, remplacer ce fichier par un service (Supabase Auth…)
 * en gardant les mêmes fonctions : les pages n'ont pas à changer.
 */
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export const ROLES = {
  admin: { label: 'Administrateur', tone: 'blue', text: 'Accès complet et gestion des comptes' },
  scolarite: { label: 'Scolarité', tone: 'green', text: 'Gère toutes les données et les emplois du temps' },
  enseignant: { label: 'Enseignant', tone: 'orange', text: 'Voit son emploi du temps, note ses séances (1 / 0) et règle ses disponibilités' },
}
const clean = (email) => email.trim().toLowerCase()

export function AuthProvider({ children }) {
  const [accounts, setAccounts] = useLocalStorage('auth:accounts', [])
  const [sessionId, setSessionId] = useLocalStorage('auth:session', null)
  const user = useMemo(() => accounts.find((a) => a.id === sessionId && a.active) ?? null, [accounts, sessionId])

  const patch = (id, data) => setAccounts((l) => l.map((a) => (a.id === id ? { ...a, ...data } : a)))
  const isLastAdmin = (id) => !accounts.some((a) => a.id !== id && a.role === 'admin' && a.active)
  const emailTaken = (email, id) => accounts.some((a) => a.id !== id && a.email === clean(email))
  const needAdmin = () => { if (user?.role !== 'admin') throw new Error("Réservé à l'administrateur") }

  /** Premier lancement : création du compte administrateur. */
  const setup = async ({ name, email, password }) => {
    if (accounts.length) throw new Error('Un administrateur existe déjà')
    const account = { id: uid('u'), name: name.trim(), email: clean(email), role: 'admin', teacherId: '', active: true, temporary: false, ...(await hashPassword(password)) }
    setAccounts([account])
    setSessionId(account.id)
  }

  const login = async (email, password) => {
    const account = accounts.find((a) => a.email === clean(email))
    if (!account || !(await checkPassword(password, account))) throw new Error('E-mail ou mot de passe incorrect')
    if (!account.active) throw new Error("Ce compte est désactivé. Contactez l'administrateur.")
    setSessionId(account.id)
  }
  const logout = () => setSessionId(null)

  /** Crée ou modifie un compte ; `password` (facultatif en modification) est provisoire. */
  const saveAccount = async ({ id, name, email, role, teacherId, password }) => {
    needAdmin()
    const data = {
      name: name.trim(), email: clean(email), role, teacherId: role === 'enseignant' ? teacherId : '',
      ...(password && { ...(await hashPassword(password)), temporary: id !== user.id }),
    }
    if (id) patch(id, data)
    else setAccounts((l) => [...l, { id: uid('u'), active: true, ...data }])
  }
  const setActive = (id, active) => { needAdmin(); if (active || !isLastAdmin(id)) patch(id, { active }) }
  const removeAccount = (id) => { needAdmin(); if (id !== user.id && !isLastAdmin(id)) setAccounts((l) => l.filter((a) => a.id !== id)) }

  const changePassword = async (current, next) => {
    if (!(await checkPassword(current, user))) throw new Error('Le mot de passe actuel est incorrect')
    patch(user.id, { ...(await hashPassword(next)), temporary: false })
  }

  return (
    <Ctx.Provider value={{ accounts, user, needsSetup: !accounts.length, setup, login, logout, saveAccount, setActive, removeAccount, changePassword, emailTaken, isLastAdmin }}>
      {children}
    </Ctx.Provider>
  )
}
