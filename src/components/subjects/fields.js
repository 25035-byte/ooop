import { SPECIALTIES } from '../../data/mockData'

export const COMMON = 'commun'
export const isCommon = (s) => s.track === COMMON
export const TRACK_OPTIONS = [{ value: COMMON, label: 'Tronc commun' }, ...SPECIALTIES.map((x) => ({ value: x, label: `Spécialité : ${x}` }))]
export const BLANK_SUBJECT = { code: '', name: '', track: COMMON, teacherId: '', weeklyHours: 3, groupIds: [] }

const option = (x) => ({ value: x.id, label: x.name })

/** Champs du formulaire d'une matière, partagés par les pages « Matières » et « Groupes ». */
export const subjectFields = ({ teachers, groups, tracks = TRACK_OPTIONS }) => [
  { name: 'track', label: 'Type de matière', type: 'select', required: true, options: tracks, full: true },
  { name: 'code', label: 'Code', required: true, placeholder: 'INF101' }, { name: 'name', label: 'Intitulé', required: true },
  { name: 'teacherId', label: 'Enseignant', type: 'select', required: true, options: teachers.map(option) },
  { name: 'weeklyHours', label: 'Heures par semaine et par groupe', type: 'number', required: true, min: 0.5, rules: { min: { value: 0.5, message: 'Minimum 0,5 h' }, max: { value: 20, message: 'Maximum 20 h' } } },
  { name: 'groupIds', label: 'Groupes associés', type: 'checkboxes', options: groups.map(option), full: true },
]
