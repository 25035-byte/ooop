import { Menu } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'
import { navFor } from './nav'

const MAIN = ['/', '/emplois-du-temps', '/devoirs', '/matieres']
const item = 'relative flex h-15 w-full flex-col items-center justify-center gap-1 text-[12px] font-semibold active:bg-slate-50'

/** Navigation au pouce sur téléphone : quatre pages principales, le reste dans « Plus ». */
export default function BottomNav({ onMore, pathname }) {
  const { conflicts, canEdit } = useData()
  const { user, accounts } = useAuth()
  const waiting = user.role === 'admin' && accounts.some((a) => a.pending)
  const nav = navFor(user.role)
  const all = nav.length <= 4 // tout tient dans la barre : pas de « Plus »
  const main = all ? nav : MAIN.map((path) => nav.find((n) => n.path === path))
  const other = !main.some((n) => n.path === pathname)
  return (
    <nav aria-label="Navigation rapide" className="no-print bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid auto-cols-fr grid-flow-col">
        {main.map(({ path, short, icon: Icon }) => (
          <li key={path}>
            <NavLink to={path} end={path === '/'} className={({ isActive }) => `${item} ${isActive ? 'text-secondary' : 'text-slate-600'}`}>
              {({ isActive }) => <>
                <span className={`relative grid h-7 w-12 place-items-center rounded-full ${isActive ? 'bg-brand text-white' : ''}`}>
                  <Icon size={20} />
                  {path === '/emplois-du-temps' && canEdit && conflicts.list.length > 0 && <span className="absolute right-2 top-0.5 size-2 rounded-full bg-warning" />}
                </span>
                {short}
              </>}
            </NavLink>
          </li>
        ))}
        {!all && <li><button type="button" onClick={onMore} aria-label="Plus de pages" className={`${item} ${other ? 'text-secondary' : 'text-slate-600'}`}><span className={`relative grid h-7 w-12 place-items-center rounded-full ${other ? 'bg-brand text-white' : ''}`}><Menu size={20} />{waiting && <span className="absolute right-2 top-0.5 size-2 rounded-full bg-warning" />}</span>Plus</button></li>}
      </ul>
    </nav>
  )
}
