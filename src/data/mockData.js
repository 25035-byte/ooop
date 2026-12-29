import { OFFICIAL_WEEKS, buildOfficial } from './supnum'
import { SPECIALTIES } from './specialties'

// Listes de choix et données de départ : les emplois du temps officiels de SupNum (data/supnum).

export const ACADEMIC_YEARS = ['2025-2026', '2026-2027', '2027-2028']
export const CURRENT_YEAR = '2026-2027'
export { SPECIALTIES }

export const LEVELS = ['L1', 'L2', 'L3', 'M1', 'M2']
export const GRADES = ['Professeur', 'Maître de conférences', 'Maître assistant', 'Vacataire']
export const ROOM_TYPES = ['Amphithéâtre', 'Salle de cours', 'Laboratoire', 'En ligne']
export const ROOM_STATUSES = ['Disponible', 'Maintenance']
export const EQUIPMENTS = ['Vidéoprojecteur', 'Tableau interactif', 'Postes informatiques', 'Climatisation', 'Sonorisation', 'Baie réseau']
export const SESSION_TYPES = ['CM', 'TD', 'TP']

export const periods = [
  ['P1', '08:30', '09:45'], ['P2', '09:55', '11:20'], ['P3', '11:30', '13:00'], ['P4', '15:00', '16:30'], ['P5', '17:00', '18:30'],
].map(([name, start, end]) => ({ id: name, name, start, end }))

export const { teachers, rooms, groups, subjects, sessions } = buildOfficial()
/** Semaines officielles déjà installées dans ce navigateur. */
export const IMPORTS = OFFICIAL_WEEKS.map((w) => w.key)
export const students = []
export const homework = []
export const buildActivities = () => []

export const INSTITUTION = 'Institut Supérieur du Numérique'
