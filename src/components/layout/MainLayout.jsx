import { Suspense, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { PageSkeleton } from '../common/ui'
import BottomNav from './BottomNav'
import Header from './Header'
import { NAV, navFor } from './nav'
import Sidebar from './Sidebar'

export default function MainLayout() {
  const [collapsed, setCollapsed] = useLocalStorage('sidebar', false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()
  const { user } = useAuth()
  const nav = navFor(user.role)
  const forbidden = NAV.some((n) => n.path === pathname) && !nav.some((n) => n.path === pathname)
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = `${NAV.find((n) => n.path === pathname)?.label ?? 'Page introuvable'} · OptiPlan`
  }, [pathname])
  if (forbidden) return <Navigate to={nav[0].path} replace />
  return (
    <div className="flex min-h-dvh">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-3 max-md:pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6"><Suspense fallback={<PageSkeleton />}><div key={pathname} className="page-in"><Outlet /></div></Suspense></main>
        {nav.length > 1 && <BottomNav pathname={pathname} onMore={() => setMobileOpen(true)} />}
      </div>
    </div>
  )
}
