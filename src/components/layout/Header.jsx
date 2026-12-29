import { useEffect, useId, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, KeyRound, LogOut, Menu, Moon, Plus, RotateCcw, Search, ShieldCheck, Sun, X } from 'lucide-react'
import { ACADEMIC_YEARS } from '../../data/mockData'
import { ROLES, useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useTheme } from '../../hooks/useTheme'
import { slotLabel } from '../../utils/scheduling'
import { dateOf } from '../../utils/weeks'
import ActivityIcon from '../common/ActivityIcon'
import PasswordForm from '../auth/PasswordForm'
import ConfirmDialog from '../common/ConfirmDialog'
import Modal from '../common/Modal'
import ThemeToggle from '../common/ThemeToggle'
import { timeAgo, weekLabel } from '../common/time'
import { useToast } from '../common/Toast'
import GlobalSearch from './GlobalSearch'
import Logo from './Logo'
import { NAV, WEEK_PAGES } from './nav'
import Popover from './Popover'

function Notifications() {
  const { notifications, markRead } = useData()
  const navigate = useNavigate()
  const unread = notifications.filter((n) => !n.read)
  return (
    <Popover label={`Notifications, ${unread.length} non lues`} className="fixed! inset-x-3 top-16! sm:absolute! sm:inset-x-auto sm:right-0! sm:top-full! sm:w-96"
      trigger={<span className="relative"><Bell size={18} />{unread.length > 0 && <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-alert px-1 text-center text-xs font-semibold leading-4 text-white">{unread.length}</span>}</span>}>
      {(close) => <>
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <h2 className="font-semibold">Notifications</h2>
          <button type="button" disabled={!unread.length} onClick={() => markRead(unread.map((n) => n.id))} className="py-1 text-sm font-medium text-secondary hover:underline disabled:text-slate-500 disabled:no-underline">Tout marquer comme lu</button>
        </div>
        <ul className="max-h-96 divide-y divide-line overflow-y-auto">
          {!notifications.length && <li className="px-4 py-8 text-center text-muted">Aucune notification</li>}
          {notifications.map((n) => (
            <li key={n.id}>
              <button type="button" className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50 ${n.read ? '' : 'bg-violet-50/50'}`}
                onClick={() => { markRead([n.id]); if (n.sessionId) { navigate(`/emplois-du-temps?seance=${n.sessionId}&semaine=${n.week}`); close() } }}>
                <ActivityIcon type={n.kind} />
                <span className="min-w-0 flex-1"><span className={`block ${n.read ? 'text-slate-600' : 'font-medium'}`}>{n.text}</span><span className="text-sm text-muted">{n.at ? timeAgo(n.at) : slotLabel(n.day, n.slot)}</span></span>
                {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-secondary" aria-label="Non lue" />}
              </button>
            </li>
          ))}
        </ul>
      </>}
    </Popover>
  )
}

const menuItem = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-100'

export default function Header({ onMenu }) {
  const { year, setYear, reset, week } = useData()
  const { user, logout } = useAuth()
  const teacher = user.role === 'enseignant'
  const passwordForm = useId()
  const [password, setPassword] = useState(false)
  const { pathname } = useLocation()
  const toast = useToast()
  const theme = useTheme()
  const [searching, setSearching] = useState(false)
  const [confirm, setConfirm] = useState(false)
  useEffect(() => setSearching(false), [pathname])
  const page = NAV.find((n) => n.path === pathname)
  // Ces pages ont leur propre choix de semaine
  const subtitle = WEEK_PAGES.includes(pathname) ? `Année ${year}` : [weekLabel(dateOf(week.current)), year].join(' · ')
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center gap-1.5 sm:h-[84px] px-3 sm:gap-2 sm:px-6">
        <button type="button" className="btn-icon max-md:hidden lg:hidden" onClick={onMenu} aria-label="Ouvrir le menu"><Menu size={20} /></button>
        <Link to="/" aria-label="Accueil OptiPlan" className="mr-auto min-w-0 rounded-lg md:hidden"><Logo phone /></Link>
        <div className="mr-auto min-w-0 max-md:hidden"><h1 className="truncate text-[22px] font-bold leading-7 tracking-tight">{page?.label ?? 'Page introuvable'}</h1><p className="truncate text-sm text-muted">{subtitle}</p></div>
        {!teacher && <GlobalSearch key={pathname} className="hidden w-60 xl:block" />}
        {!teacher && <button type="button" className="btn-icon xl:hidden" onClick={() => setSearching(!searching)} aria-label={searching ? 'Fermer la recherche' : 'Rechercher'}>{searching ? <X size={18} /> : <Search size={18} />}</button>}
        <select aria-label="Année universitaire" value={year} onChange={(e) => { setYear(e.target.value); toast(`Année ${e.target.value} affichée`) }} className="field hidden w-34 lg:block">
          {ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}
        </select>
        <ThemeToggle className="max-sm:hidden" />
        <Notifications />
        <Popover label="Profil utilisateur" className="w-72" triggerClass="flex h-11 min-w-11 items-center justify-center gap-2 rounded-md px-1.5 hover:bg-slate-100"
          trigger={<><span className="grid size-7 place-items-center rounded-full bg-brand text-[12px] font-semibold text-white">{initials}</span><ChevronDown size={14} className="hidden text-slate-500 sm:block" /></>}>
          {(close) => <>
            <div className="border-b border-line px-4 py-3"><p className="font-semibold">{user.name}</p><p className="text-sm text-muted">{ROLES[user.role].label}</p><p className="truncate text-sm text-muted">{user.email}</p></div>
            <div className="p-1">
              {user.role === 'admin' && <Link to="/comptes" onClick={close} className={menuItem}><ShieldCheck size={16} className="text-slate-500" />Gérer les comptes</Link>}
              <button type="button" onClick={theme.toggle} className={`${menuItem} sm:hidden`}>{theme.dark ? <Sun size={16} className="text-slate-500" /> : <Moon size={16} className="text-slate-500" />}{theme.label}</button>
              <button type="button" onClick={() => { close(); setPassword(true) }} className={menuItem}><KeyRound size={16} className="text-slate-500" />Changer le mot de passe</button>
              {user.role === 'admin' && <button type="button" onClick={() => { close(); setConfirm(true) }} className={menuItem}><RotateCcw size={16} className="text-slate-500" />Rétablir les données SupNum</button>}
              <button type="button" onClick={logout} className={`${menuItem} text-danger`}><LogOut size={16} />Se déconnecter</button>
            </div>
          </>}
        </Popover>
        {page && (!teacher || pathname === '/devoirs') && <Link to={page.action.to} aria-label={page.action.label} title={page.action.label} className="grid size-11 shrink-0 place-items-center rounded-full transition active:scale-90 sm:inline-flex sm:h-10 sm:w-auto sm:pointer-coarse:h-11 sm:items-center sm:gap-2 sm:rounded-lg sm:bg-brand sm:px-4 sm:font-semibold sm:whitespace-nowrap sm:text-white sm:hover:bg-primary">
          <span className="grid size-7 place-items-center rounded-full bg-brand text-white sm:size-auto sm:bg-transparent"><Plus size={17} strokeWidth={2.4} /></span><span className="hidden sm:inline">{page.action.label}</span>
        </Link>}
      </div>
      {searching && <div className="border-t border-line p-3 xl:hidden"><GlobalSearch autoFocus onDone={() => setSearching(false)} /></div>}
      {password && (
        <Modal size="sm" title="Changer le mot de passe" onClose={() => setPassword(false)} footer={<>
          <button type="button" className="btn-outline" onClick={() => setPassword(false)}>Annuler</button>
          <button type="submit" form={passwordForm} className="btn-primary">Enregistrer</button>
        </>}><PasswordForm id={passwordForm} onDone={() => { setPassword(false); toast('Mot de passe modifié') }} /></Modal>
      )}
      {confirm && <ConfirmDialog title="Rétablir les données de SupNum ?" confirmLabel="Rétablir" onClose={() => setConfirm(false)} message="Les emplois du temps officiels de SupNum seront rétablis. Tout ce que vous avez ajouté ou modifié sera supprimé, y compris les devoirs. Les comptes sont conservés." onConfirm={() => { reset(); toast('Données de SupNum rétablies') }} />}
    </header>
  )
}
