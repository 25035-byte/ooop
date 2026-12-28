import { splitByLevel } from '../utils/upgrade'
import { SPECIALTIES } from './specialties'

// Données fictives de démonstration. Toute la génération est déterministe :
// le même jeu de données est produit à chaque réinitialisation.

export const ACADEMIC_YEARS = ['2025-2026', '2026-2027', '2027-2028']
export const CURRENT_YEAR = '2026-2027'
export { SPECIALTIES }

/** Matières propres à certaines spécialités ; les autres concernent toutes les spécialités (tronc commun). */
const SPECIALTIES_OF = { MAT101: ['DSI', 'IDS', 'DWM'], INF202: ['DSI', 'DWM'], INF301: ['DSI', 'IDS', 'DWM'], RES201: ['RSS'], RES301: ['RSS'], MUL201: ['DWM'] }
export const LEVELS = ['L1', 'L2', 'L3', 'M1', 'M2']
export const GRADES = ['Professeur', 'Maître de conférences', 'Maître assistant', 'Vacataire']
export const ROOM_TYPES = ['Amphithéâtre', 'Salle de cours', 'Laboratoire']
export const ROOM_STATUSES = ['Disponible', 'Maintenance']
export const EQUIPMENTS = ['Vidéoprojecteur', 'Tableau interactif', 'Postes informatiques', 'Climatisation', 'Sonorisation', 'Baie réseau']
export const SESSION_TYPES = ['Cours', 'TD', 'TP']

export const periods = [
  ['P1', '08:30', '09:45'], ['P2', '09:55', '11:20'], ['P3', '11:30', '13:00'], ['P4', '15:00', '16:30'], ['P5', '17:00', '18:30'],
].map(([name, start, end]) => ({ id: name, name, start, end }))

export const teachers = [
  ['Mohamed Ould Sidi', 'Professeur', 'Mathématiques', 12, ['0-P5', '3-P4', '3-P5', '5-P1', '5-P2', '5-P3', '5-P4', '5-P5']],
  ['Aïcha Mint Ahmed', 'Maître de conférences', 'Informatique', 14, ['2-P1', '2-P2', '5-P4', '5-P5']],
  ['Cheikh Diallo', 'Maître assistant', 'Informatique', 16, ['4-P4', '4-P5']],
  ['Fatimetou Mint Salem', 'Maître de conférences', 'Informatique', 14, ['0-P1', '5-P3', '5-P4', '5-P5']],
  ['Abdoulaye Sow', 'Maître assistant', 'Réseaux', 16, ['1-P5', '3-P5']],
  ['Mariem Mint Ely', 'Professeur', 'Mathématiques', 12, ['0-P4', '0-P5', '4-P3', '4-P4', '4-P5']],
  ['Ousmane Ba', 'Vacataire', 'Multimédia', 10, ['0-P1', '0-P2', '0-P3', '1-P1', '1-P2']],
  ['Khadija Mint Brahim', 'Maître assistant', 'Langues', 16, ['5-P1', '5-P2', '5-P3', '5-P4', '5-P5']],
  ['Sidi Ould Mohamed', 'Maître de conférences', 'Réseaux', 14, ['2-P4', '2-P5']],
  ['Aminata Kane', 'Vacataire', 'Gestion', 10, ['1-P4', '1-P5', '3-P1', '3-P2']],
].map(([name, grade, department, maxHours, unavailable], i) => ({
  id: `t${i + 1}`,
  name, grade, department, maxHours, unavailable,
  email: `${name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(' ').filter((w) => !['ould', 'mint'].includes(w)).join('.')}@optiplan.example`,
  phone: `+222 00 00 00 ${String(i + 1).padStart(2, '0')}`,
}))

export const rooms = [
  ['Amphi A', 'Amphithéâtre', 120, 'Bloc A', ['Vidéoprojecteur', 'Sonorisation', 'Climatisation']],
  ['Amphi B', 'Amphithéâtre', 90, 'Bloc A', ['Vidéoprojecteur', 'Sonorisation']],
  ['Salle 101', 'Salle de cours', 45, 'Bloc B', ['Vidéoprojecteur', 'Climatisation']],
  ['Salle 102', 'Salle de cours', 45, 'Bloc B', ['Vidéoprojecteur']],
  ['Salle 201', 'Salle de cours', 36, 'Bloc B', ['Tableau interactif', 'Climatisation']],
  ['Labo Info 1', 'Laboratoire', 40, 'Bloc C', ['Postes informatiques', 'Vidéoprojecteur', 'Climatisation']],
  ['Labo Info 2', 'Laboratoire', 32, 'Bloc C', ['Postes informatiques', 'Climatisation']],
  ['Labo Réseaux', 'Laboratoire', 30, 'Bloc C', ['Postes informatiques', 'Baie réseau'], 'Maintenance'],
].map(([name, type, capacity, building, equipment, status = 'Disponible'], i) => ({
  id: `r${i + 1}`, name, type, capacity, building, equipment, status, unavailable: [],
}))

// Tronc commun : les groupes sont définis par niveau, sans spécialité
export const groups = [
  ['L1-G1', 'L1', 42], ['L1-G2', 'L1', 40], ['L1-G3', 'L1', 35],
  ['L2-G1', 'L2', 38], ['L2-G2', 'L2', 31], ['L2-G3', 'L2', 28],
  ['L3-G1', 'L3', 34], ['L3-G2', 'L3', 27],
].map(([name, level, students], i) => ({ id: `g${i + 1}`, name, level, students }))

const catalogue = [
  ['MAT101', 'Algèbre linéaire', 't1', 3], ['MAT102', 'Analyse', 't6', 3],
  ['INF101', 'Algorithmique', 't2', 4.5], ['INF102', "Architecture des ordinateurs", 't5', 3],
  ['LAN101', 'Anglais technique', 't8', 1.5], ['INF201', 'Bases de données', 't4', 4.5],
  ['INF202', 'Programmation web', 't3', 4.5], ['MAT201', 'Probabilités et statistiques', 't6', 3],
  ['RES201', 'Réseaux informatiques', 't9', 4.5], ['MUL201', 'Design graphique', 't7', 3],
  ['MAT301', 'Recherche opérationnelle', 't1', 4.5], ['INF301', 'Génie logiciel', 't2', 3],
  ['RES301', 'Sécurité des systèmes', 't5', 4.5], ['GES301', 'Gestion de projet', 't10', 1.5],
].map(([code, name, teacherId, weeklyHours], i) => ({ id: `s${i + 1}`, code, name, teacherId, weeklyHours, specialties: SPECIALTIES_OF[code] ?? SPECIALTIES.map((s) => s.code) }))

// Programme : pour chaque groupe, [index matière, type de séance]
const L1 = [[0, 'Cours'], [0, 'TD'], [1, 'Cours'], [2, 'Cours'], [2, 'TP'], [3, 'Cours'], [4, 'TD']]
const PROGRAM = {
  g1: L1, g2: L1, g3: [[0, 'Cours'], [2, 'Cours'], [2, 'TP'], [9, 'Cours'], [9, 'TP'], [4, 'TD']],
  g4: [[5, 'Cours'], [5, 'TP'], [6, 'Cours'], [6, 'TP'], [7, 'Cours'], [7, 'TD'], [4, 'TD']],
  g5: [[8, 'Cours'], [8, 'TP'], [5, 'Cours'], [5, 'TP'], [7, 'Cours'], [3, 'TD'], [4, 'TD']],
  g6: [[9, 'Cours'], [9, 'TP'], [6, 'Cours'], [6, 'TP'], [13, 'Cours'], [4, 'TD']],
  g7: [[10, 'Cours'], [10, 'TD'], [11, 'Cours'], [5, 'TP'], [6, 'TP'], [13, 'Cours'], [4, 'TD']],
  g8: [[12, 'Cours'], [12, 'TP'], [8, 'TP'], [10, 'Cours'], [11, 'Cours'], [13, 'Cours']],
}

const groupsOf = (i) => Object.entries(PROGRAM).filter(([, list]) => list.some(([s]) => s === i)).map(([g]) => g)
catalogue.forEach((s, i) => { s.groupIds = groupsOf(i) })

const FIRST = ['Ahmed', 'Mariem', 'Sidi', 'Aminetou', 'Mohamed', 'Khadijetou', 'Oumar', 'Zeinabou', 'Brahim', 'Coumba', 'Yahya', 'Salma', 'Ibrahima', 'Toutou', 'Moustapha', 'Hawa', 'El Hacen', 'Vatma', 'Demba']
const LAST = ['Diop', 'Ould Ely', 'Sy', 'Ould Cheikh', 'Ba', 'Ould Ahmed', 'Kane', 'Ould Salem', 'Sarr', 'Ould Brahim', 'Diallo', 'Ould Mahmoud', 'Thiam', 'Ould Bah', 'Camara', 'Ould Vall', 'Wade']
const FEMALE = new Set(['Mariem', 'Aminetou', 'Khadijetou', 'Zeinabou', 'Coumba', 'Salma', 'Toutou', 'Hawa', 'Vatma'])
/** Une fiche fictive par étudiant : l'effectif des groupes correspond aux inscrits. */
export const students = groups.flatMap((g) => Array.from({ length: g.students }, () => g.id)).map((groupId, i) => {
  const first = FIRST[i % FIRST.length]
  const last = LAST[i % LAST.length].replace('Ould', FEMALE.has(first) ? 'Mint' : 'Ould')
  const code = String(26001 + i)
  return { id: `e${i + 1}`, code, name: `${first} ${last}`, email: `${code}@etu.optiplan.example`, groupId }
})

function buildSessions(year, seed, conflicts) {
  let n = seed
  const rand = (max) => { n = (n * 1103515245 + 12345) % 2147483648; return Math.floor((n / 2147483648) * max) }
  const out = []
  const busy = new Set()
  for (const g of groups) {
    PROGRAM[g.id].forEach(([si, type], k) => {
      const subject = catalogue[si]
      const teacher = teachers.find((t) => t.id === subject.teacherId)
      const suited = rooms.filter((r) => r.status === 'Disponible' && r.capacity >= g.students && (type === 'TP' ? r.type === 'Laboratoire' : r.type !== 'Laboratoire'))
      const pool = suited.length ? suited : rooms.filter((r) => r.status === 'Disponible' && r.capacity >= g.students)
      for (let tries = 0; tries < 400; tries++) {
        // Samedi et P5 volontairement moins fréquents
        const day = rand(20) === 0 ? 5 : rand(5)
        const slot = `P${rand(12) === 0 ? 5 : rand(4) + 1}`
        const key = `${day}-${slot}`
        const room = pool[rand(pool.length)]
        const ids = [subject.teacherId, g.id, room.id].map((id) => `${id}@${key}`)
        if (teacher.unavailable.includes(key) || ids.some((i) => busy.has(i))) continue
        ids.forEach((i) => busy.add(i))
        out.push({ id: `${year.slice(2, 4)}-${g.id}-${k + 1}`, year, subjectId: subject.id, teacherId: subject.teacherId, groupId: g.id, roomId: room.id, day, slot, type, note: '' })
        break
      }
    })
  }
  // Quelques conflits réalistes à corriger (salle, enseignant, groupe, capacité)
  if (conflicts) {
    const move = (a, b, extra = {}) => Object.assign(out[a], { day: out[b].day, slot: out[b].slot }, extra)
    const find = (g, k) => out.findIndex((s) => s.id === `${year.slice(2, 4)}-${g}-${k}`)
    move(find('g2', 1), find('g1', 1))
    move(find('g4', 5), find('g1', 6), { roomId: out[find('g1', 6)].roomId })
    move(find('g7', 5), find('g7', 3))
    move(find('g6', 3), find('g4', 4))
    out[find('g1', 7)].roomId = 'r5'
  }
  return out
}

// Une matière par niveau : « Anglais technique » existe en L1, L2 et L3 avec un code différent
export const { subjects, sessions } = splitByLevel({
  subjects: catalogue, groups, sessions: [...buildSessions('2025-2026', 77, false), ...buildSessions('2026-2027', 2026, true)],
})

const ago = (min) => new Date(Date.now() - min * 60000).toISOString()
export const buildActivities = () => [
  ['create', 'Séance « Recherche opérationnelle » ajoutée pour L3-G1', 18],
  ['alert', 'Labo Réseaux placé en maintenance', 95],
  ['update', "Disponibilités d'Aïcha Mint Ahmed mises à jour", 210],
  ['create', 'Groupe L2-G3 créé (28 étudiants)', 1500],
  ['update', 'Capacité de la Salle 201 ajustée à 36 places', 2980],
].map(([type, text, min], i) => ({ id: `a${i}`, type, text, at: ago(min) }))

export const INSTITUTION = 'Institut Supérieur du Numérique'
