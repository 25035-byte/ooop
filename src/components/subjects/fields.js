import { LEVELS, SPECIALTIES } from '../../data/mockData'
import { asList } from '../common/FormField'

const CODES = SPECIALTIES.map((s) => s.code)
/** Tronc commun : la matière concerne toutes les spécialités. */
export const isCommon = (s) => CODES.every((c) => s.specialties.includes(c))
/** Codes dans l'ordre de la liste : « DSI, IDS, DWM ». */
export const specialtiesOf = (s) => CODES.filter((c) => s.specialties.includes(c))
export const specialtyText = (s) => (isCommon(s) ? 'Tronc commun' : specialtiesOf(s).join(', ') || 'Sans spécialité')
export const SPECIALTY_OPTIONS = SPECIALTIES.map((s) => ({ value: s.code, label: `${s.code} – ${s.name}` }))
export const BLANK_SUBJECT = { code: '', name: '', level: '', specialties: [], teacherId: '', weeklyHours: 3, groupIds: [] }

const option = (x) => ({ value: x.id, label: x.name })
const byName = (a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true })

/**
 * Champs du formulaire d'une matière, partagés par les pages « Matières » et « Groupes ».
 * plannedLevels(id) : niveaux des séances déjà planifiées, pour refuser un changement qui les contredirait.
 */
export const subjectFields = ({ teachers, groups, plannedLevels }) => {
  const inLevel = (level) => groups.filter((g) => g.level === level).sort(byName)
  return [
    { name: 'code', label: 'Code', required: true, placeholder: 'INF101' }, { name: 'name', label: 'Intitulé', required: true },
    { name: 'level', label: "Niveau d'études", type: 'select', required: true, options: LEVELS, hint: 'Un seul niveau par matière',
      effect: (level, form) => form.setValue('groupIds', inLevel(level).map((g) => g.id), { shouldDirty: true }),
      rules: { validate: (v, all) => {
        const other = all.id ? plannedLevels('subjects', all.id).filter((l) => l !== v) : []
        return !other.length || `Des séances de cette matière sont planifiées en ${other.join(' et ')}. Modifiez-les ou supprimez-les d'abord.`
      } } },
    { name: 'teacherId', label: 'Enseignant', type: 'select', options: teachers.map(option), hint: 'Facultatif si plusieurs enseignants se partagent la matière' },
    { name: 'specialties', label: 'Spécialités', type: 'checkboxes', required: true, full: true, options: SPECIALTY_OPTIONS, all: 'Toutes (tronc commun)', rules: { validate: (v) => asList(v).length > 0 || 'Cochez au moins une spécialité' } },
    { name: 'weeklyHours', label: 'Heures par semaine et par groupe', type: 'number', hint: 'Facultatif', min: 0.5, rules: { min: { value: 0.5, message: 'Minimum 0,5 h' }, max: { value: 20, message: 'Maximum 20 h' } } },
    { name: 'groupIds', label: 'Groupes associés', type: 'checkboxes', chips: true, full: true, options: (v) => inLevel(v.level).map(option), empty: 'Choisissez un niveau pour voir ses groupes.' },
  ]
}
