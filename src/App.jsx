import { lazy } from 'react'
import { HashRouter, Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { MapPinOff } from 'lucide-react'
import { ToastProvider } from './components/common/Toast'
import { EmptyState } from './components/common/ui'
import MainLayout from './components/layout/MainLayout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import Login, { FirstPassword } from './pages/Login'
import { IS_PREVIEW } from './utils/env'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Teachers = lazy(() => import('./pages/Teachers'))
const Students = lazy(() => import('./pages/Students'))
const Classrooms = lazy(() => import('./pages/Classrooms'))
const Subjects = lazy(() => import('./pages/Subjects'))
const Groups = lazy(() => import('./pages/Groups'))
const Timetable = lazy(() => import('./pages/Timetable'))
const Accounts = lazy(() => import('./pages/Accounts'))
const Periods = lazy(() => import('./pages/Periods'))

// HashRouter : aucune règle de réécriture à configurer chez l'hébergeur.
const Router = IS_PREVIEW ? MemoryRouter : HashRouter

/** Rien n'est affiché de l'application sans connexion. */
function Gate({ children }) {
  const { user } = useAuth()
  if (!user) return <Login />
  if (user.temporary) return <FirstPassword />
  return <DataProvider key={user.id}>{children}</DataProvider>
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Gate>
        <Router>
          <Routes>
            <Route element={<MainLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="enseignants" element={<Teachers />} />
              <Route path="etudiants" element={<Students />} />
              <Route path="salles" element={<Classrooms />} />
              <Route path="matieres" element={<Subjects />} />
              <Route path="groupes" element={<Groups />} />
              <Route path="emplois-du-temps" element={<Timetable />} />
              <Route path="plages" element={<Periods />} />
              <Route path="comptes" element={<Accounts />} />
              <Route path="*" element={<EmptyState icon={MapPinOff} title="Cette page n'existe pas" action={<Link to="/" className="btn-primary">Retour au tableau de bord</Link>} />} />
            </Route>
          </Routes>
        </Router>
        </Gate>
      </ToastProvider>
    </AuthProvider>
  )
}
