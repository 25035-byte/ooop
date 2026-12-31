import { BookOpen, Building2, CalendarDays, ClipboardList, Clock, GraduationCap, House, LayoutDashboard, ShieldCheck, UserCheck, Users } from 'lucide-react'

const newSession = { label: 'Nouvelle séance', to: '/emplois-du-temps?action=nouveau' }
const add = (path, label) => ({ label, to: `${path}?action=nouveau` })

// short : nom dans la barre du bas et dans l'en-tête du téléphone
export const NAV = [
  { path: '/', label: 'Tableau de bord', short: 'Accueil', icon: LayoutDashboard, action: newSession },
  { path: '/emplois-du-temps', label: 'Emploi du temps', short: 'Planning', icon: CalendarDays, action: newSession },
  { path: '/devoirs', label: 'Devoirs', short: 'Devoirs', icon: ClipboardList, action: add('/devoirs', 'Ajouter un devoir') },
  { path: '/matieres', label: 'Matières', short: 'Matières', icon: BookOpen, action: add('/matieres', 'Nouvelle matière') },
  { path: '/groupes', label: 'Groupes', short: 'Groupes', icon: Users, action: add('/groupes', 'Nouveau groupe') },
  { path: '/enseignants', label: 'Enseignants', short: 'Enseignants', icon: UserCheck, action: add('/enseignants', 'Nouvel enseignant') },
  { path: '/etudiants', label: 'Étudiants', short: 'Étudiants', icon: GraduationCap, action: add('/etudiants', 'Nouvel étudiant') },
  { path: '/salles', label: 'Salles', short: 'Salles', icon: Building2, action: add('/salles', 'Nouvelle salle') },
  { path: '/plages', label: 'Plages horaires', short: 'Plages', icon: Clock, action: add('/plages', 'Nouvelle plage') },
  { path: '/comptes', label: 'Comptes', short: 'Comptes', icon: ShieldCheck, action: add('/comptes', 'Nouveau compte'), roles: ['admin'] },
]

// L'enseignant et l'étudiant ont leur propre page d'accueil, centrée sur leur journée
const HOME = { ...NAV[0], label: 'Accueil', icon: House, action: undefined }
const PAGES = { enseignant: ['/emplois-du-temps', '/devoirs', '/matieres'], etudiant: ['/emplois-du-temps', '/devoirs'] }

/** Pages visibles selon le rôle. */
export const navFor = (role) => (PAGES[role] ? [HOME, ...NAV.filter((n) => PAGES[role].includes(n.path))] : NAV.filter((n) => !n.roles || n.roles.includes(role)))

/** Pages où l'on choisit la semaine affichée. */
export const WEEK_PAGES = ['/emplois-du-temps', '/devoirs', '/matieres']
