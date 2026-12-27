import { Menu } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useData } from '../../context/DataContext'
import { NAV } from './nav'

const MAIN = ['/', '/emplois-du-temps', '/enseignants', '/salles'].map((path) => NAV.find((n) => n.path === path))
const item = 'relative flex h-15 w-full flex-col items-center justify-center gap-1 text-[11.5px] font-semibold'

/** Navigation au pouce sur téléphone : quatre pages principales, le reste dans « Plus ». */
export default function BottomNav({ onMore, pathname }) {
  const { conflicts } = useData()
  const other = !MAIN.some((n) => n.path === pathname)
  return (
    <nav aria-label="Navigation rapide" className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {MAIN.map(({ path, short, icon: Icon }) => (
          <li key={path}>
            <NavLink to={path} end={path === '/'} className={({ isActive }) => `${item} ${isActive ? 'text-secondary' : 'text-slate-600'}`}>
              {({ isActive }) => <>
                <span className={`relative grid h-7 w-12 place-items-center rounded-full ${isActive ? 'bg-violet-100' : ''}`}>
                  <Icon size={20} />
                  {path === '/emplois-du-temps' && conflicts.list.length > 0 && <span className="absolute right-2 top-0.5 size-2 rounded-full bg-warning" />}
                </span>
                {short}
              </>}
            </NavLink>
          </li>
        ))}
        <li><button type="button" onClick={onMore} aria-label="Plus de pages" className={`${item} ${other ? 'text-secondary' : 'text-slate-600'}`}><span className={`grid h-7 w-12 place-items-center rounded-full ${other ? 'bg-violet-100' : ''}`}><Menu size={20} /></span>Plus</button></li>
      </ul>
    </nav>
  )
}
