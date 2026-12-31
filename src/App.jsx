import { lazy, useEffect } from 'react'
import { BrowserRouter, Link, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MapPinOff } from 'lucide-react'
import { ToastProvider, useToast } from './components/common/Toast'
import { EmptyState } from './components/common/ui'
import MainLayout from './components/layout/MainLayout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import Login, { FirstPassword } from './pages/Login'
import { isStaff } from './utils/access'
import { IS_PREVIEW } from './utils/env'
import { onSyncError } from './utils/remote'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Home = lazy(() => import('./pages/Home'))
const Teachers = lazy(() => import('./pages/Teachers'))
const Students = lazy(() => import('./pages/Students'))
const Classrooms = lazy(() => import('./pages/Classrooms'))
const Subjects = lazy(() => import('./pages/Subjects'))
const Groups = lazy(() => import('./pages/Groups'))
const Timetable = lazy(() => import('./pages/Timetable'))
const MySubjects = lazy(() => import('./pages/MySubjects'))
const Accounts = lazy(() => import('./pages/Accounts'))
const Homework = lazy(() => import('./pages/Homework'))
const Periods = lazy(() => import('./pages/Periods'))

// Adresses directes (/emplois-du-temps) : vercel.json renvoie toutes les pages vers index.html.
const Router = IS_PREVIEW ? MemoryRouter : BrowserRouter
// Anciens liens en /#/page
if (!IS_PREVIEW && location.hash.startsWith('#/')) history.replaceState(null, '', location.hash.slice(1))

/** L'enseignant note ses séances ; les autres gèrent les matières. */
const SubjectsByRole = () => (useAuth().user.role === 'enseignant' ? <MySubjects /> : <Subjects />)

/** Accueil : la journée pour l'étudiant et l'enseignant, le pilotage pour la gestion. */
const HomeByRole = () => (isStaff(useAuth().user) ? <Dashboard /> : <Home />)

/** Rien n'est affiché de l'application sans connexion. */
function Gate({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  useEffect(() => onSyncError((e) => toast(e.message, 'warning')), [toast])
  if (!user) return <Login />
  if (user.temporary) return <FirstPassword />
  return <DataProvider key={user.id}>{children}</DataProvider>
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
        <Gate>
          <Routes>
            <Route element={<MainLayout />}>
              <Route index element={<HomeByRole />} />
              <Route path="enseignants" element={<Teachers />} />
              <Route path="etudiants" element={<Students />} />
              <Route path="salles" element={<Classrooms />} />
              <Route path="matieres" element={<SubjectsByRole />} />
              <Route path="groupes" element={<Groups />} />
              <Route path="emplois-du-temps" element={<Timetable />} />
              <Route path="devoirs" element={<Homework />} />
              <Route path="plages" element={<Periods />} />
              <Route path="comptes" element={<Accounts />} />
              {['inscription', 'configuration'].map((p) => <Route key={p} path={p} element={<Navigate to="/" replace />} />)}
              <Route path="*" element={<EmptyState icon={MapPinOff} title="Cette page n'existe pas" action={<Link to="/" className="btn-primary">Retour au tableau de bord</Link>} />} />
            </Route>
          </Routes>
        </Gate>
        </Router>
      </ToastProvider>
    </AuthProvider>
  )
}
