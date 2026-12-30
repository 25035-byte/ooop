import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { ACADEMIC_YEARS, INSTITUTION } from '../../data/mockData'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import Logo from './Logo'
import { navFor } from './nav'

function Links({ compact, onNavigate }) {
  const { conflicts, canEdit } = useData()
  const { user, accounts } = useAuth()
  const n = conflicts.list.length, waiting = accounts.filter((a) => a.pending).length
  return (
    <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-4 py-4">
      <ul className="space-y-1.5">
        {navFor(user.role).map(({ path, label, icon: Icon }) => (
          <li key={path} className="relative">
            <NavLink to={path} end={path === '/'} onClick={onNavigate} title={compact ? label : undefined} aria-label={compact ? label : undefined}
              className={({ isActive }) => `relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors ${compact ? 'justify-center' : ''} ${isActive ? 'bg-violet-100/70 text-secondary after:absolute after:-right-4 after:inset-y-0 after:w-1 after:rounded-l after:bg-secondary' : 'text-slate-600 hover:bg-slate-100 hover:text-ink'}`}>
              <Icon size={18} strokeWidth={1.9} className="shrink-0" />
              {!compact && <span className="flex-1 truncate">{label}</span>}
              {path === '/emplois-du-temps' && n > 0 && canEdit && (compact
                ? <span className="absolute right-2 top-2 size-2 rounded-full bg-warning" />
                : <span title={`${n} conflits`} className="rounded bg-warning px-1.5 text-xs font-semibold leading-5 text-[#131c36]">{n}</span>)}
              {path === '/comptes' && user.role === 'admin' && waiting > 0 && (compact
                ? <span className="absolute right-2 top-2 size-2 rounded-full bg-warning" />
                : <span title={`${waiting} à valider`} className="rounded bg-warning px-1.5 text-xs font-semibold leading-5 text-[#131c36]">{waiting}</span>)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { year, setYear } = useData()
  const drawer = useRef(null)
  useEffect(() => {
    const d = drawer.current
    if (mobileOpen && !d.open) d.showModal()
    if (!mobileOpen && d.open) d.close()
  }, [mobileOpen])

  return (
    <>
      <aside className={`no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 lg:flex ${collapsed ? 'w-[72px]' : 'w-64'}`}>
        <div className={`flex h-[84px] items-center border-b border-line ${collapsed ? 'justify-center' : 'px-4'}`}><Logo compact={collapsed} /></div>
        <Links compact={collapsed} />
        <div className="border-t border-line p-3">
          {!collapsed && <p className="px-3 pb-2 text-sm text-muted">{INSTITUTION}</p>}
          <button type="button" onClick={onToggle} aria-label={collapsed ? 'Déplier le menu' : 'Réduire le menu'} className={`flex h-10 w-full items-center gap-3 rounded-md px-3 text-slate-600 hover:bg-slate-100 hover:text-ink ${collapsed ? 'justify-center' : ''}`}>
            {collapsed ? <PanelLeftOpen size={18} /> : <><PanelLeftClose size={18} />Réduire le menu</>}
          </button>
        </div>
      </aside>

      <dialog ref={drawer} aria-label="Menu" onClose={onMobileClose} onClick={(e) => e.target === drawer.current && onMobileClose()}
        className="m-0 h-dvh max-h-none w-72 max-md:ml-auto max-w-[85vw] bg-surface p-0 backdrop:bg-black/50 lg:hidden">
        <div className="flex h-full flex-col">
          <div className="flex h-[84px] items-center justify-between border-b border-line pl-4 pr-3">
            <Logo />
            <button type="button" onClick={onMobileClose} aria-label="Fermer le menu" className="grid size-11 place-items-center rounded-md text-slate-600 hover:bg-slate-100"><X size={20} /></button>
          </div>
          <Links onNavigate={onMobileClose} />
          <label className="border-t border-line p-4 text-sm text-slate-600">
            Année universitaire
            <select value={year} onChange={(e) => setYear(e.target.value)} className="field mt-1.5">{ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}</select>
          </label>
        </div>
      </dialog>
    </>
  )
}
