import { useData } from '../../context/DataContext'
import { normalize } from '../../utils/scheduling'
import EntityFormModal from '../common/EntityFormModal'
import { useToast } from '../common/Toast'
import { BLANK_SUBJECT, COMMON, TRACK_OPTIONS, subjectFields } from '../subjects/fields'

/** Ajout d'une matière à un niveau, en tronc commun (tous les groupes cochés) ou en spécialité. */
export default function AddSubjectModal({ level, common, onClose }) {
  const { teachers, groups, subjects, save } = useData()
  const toast = useToast()
  const inLevel = groups.filter((g) => g.level === level).sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }))
  const fields = subjectFields({ teachers, groups: inLevel, tracks: TRACK_OPTIONS.filter((o) => (o.value === COMMON) === common) }).map((f) => {
    if (f.name === 'code') return { ...f, rules: { validate: (v) => !!v.trim() && (!subjects.some((s) => normalize(s.code) === normalize(v.trim())) || 'Cette valeur est déjà utilisée') || 'Ce champ est obligatoire' } }
    if (f.name === 'groupIds') return { ...f, required: true, rules: { validate: (v) => v?.length > 0 || 'Cochez au moins un groupe' } }
    return f
  })
  return (
    <EntityFormModal
      title={`${common ? 'Matière du tronc commun' : 'Matière de spécialité'} – ${level}`} fields={fields} onClose={onClose}
      defaults={{ ...BLANK_SUBJECT, track: common ? COMMON : '', groupIds: common ? inLevel.map((g) => g.id) : [] }}
      onSubmit={(v) => { save('subjects', v); onClose(); toast(`« ${v.name} » ajoutée en ${level}`) }}
    />
  )
}
