import { Suspense, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { PageSkeleton } from '../common/ui'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import BottomNav from './BottomNav'
import Header from './Header'
import { NAV, navFor } from './nav'
import Sidebar from './Sidebar'

/** Vrai quand on descend dans la page : le bouton + laisse la place au contenu, et revient dès que l'on remonte. */
function useScrollAway() {
  const [away, setAway] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const on = () => { const y = window.scrollY; if (Math.abs(y - last) < 12) return; setAway(y > last && y > 80); last = y }
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return away
}

export default function MainLayout() {
  const [collapsed, setCollapsed] = useLocalStorage('sidebar', false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const away = useScrollAway()
  const { pathname } = useLocation()
  const { user } = useAuth()
  const nav = navFor(user.role)
  const { canEdit } = useData()
  const page = nav.find((n) => n.path === pathname)
  const action = (canEdit || pathname === '/devoirs') && page?.action
  const forbidden = NAV.some((n) => n.path === pathname) && !nav.some((n) => n.path === pathname)
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = `${page?.label ?? 'Page introuvable'} · OptiPlan`
  }, [pathname, page])
  if (forbidden) return <Navigate to={nav[0].path} replace />
  return (
    <div className="flex min-h-dvh">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-3 max-md:pb-[calc(9rem+env(safe-area-inset-bottom))] sm:p-6"><Suspense fallback={<PageSkeleton />}><div key={pathname} className="page-in">
          <Outlet />
        </div></Suspense></main>
        {/* Action principale à portée du pouce ; sur grand écran, elle est dans l'en-tête */}
        {action && <Link to={action.to} aria-label={action.label} className={`no-print bottom-bar fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-20 grid size-14 place-items-center rounded-2xl bg-brand text-white shadow-lg shadow-black/20 transition duration-200 active:scale-95 focus-visible:translate-y-0 focus-visible:opacity-100 md:hidden ${away ? 'translate-y-4 opacity-0 pointer-events-none' : ''}`}><Plus size={24} /></Link>}
        {nav.length > 1 && <BottomNav pathname={pathname} onMore={() => setMobileOpen(true)} />}
      </div>
    </div>
  )
}
