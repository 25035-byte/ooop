import { SPECIALTIES } from '../../data/mockData'
import { useData } from '../../context/DataContext'
import { normalize } from '../../utils/scheduling'
import EntityFormModal from '../common/EntityFormModal'
import { useToast } from '../common/Toast'
import { BLANK_SUBJECT, subjectFields } from '../subjects/fields'

/** Ajout d'une matière à un niveau : tronc commun (toutes les spécialités cochées) ou spécialités à choisir. */
export default function AddSubjectModal({ level, common, onClose }) {
  const { teachers, groups, subjects, save, plannedLevels } = useData()
  const toast = useToast()
  const fields = subjectFields({ teachers, groups, plannedLevels }).map((f) => (f.name !== 'code' ? f
    : { ...f, rules: { validate: (v) => (!v.trim() ? 'Ce champ est obligatoire' : !subjects.some((s) => normalize(s.code) === normalize(v.trim())) || 'Cette valeur est déjà utilisée') } }))
  return (
    <EntityFormModal
      title={`${common ? 'Matière du tronc commun' : 'Matière de spécialité'} – ${level}`} fields={fields} onClose={onClose}
      defaults={{ ...BLANK_SUBJECT, level, specialties: common ? SPECIALTIES.map((s) => s.code) : [], groupIds: groups.filter((g) => g.level === level).map((g) => g.id) }}
      onSubmit={(v) => { save('subjects', v); onClose(); toast(`« ${v.name} » ajoutée en ${v.level}`) }}
    />
  )
}
