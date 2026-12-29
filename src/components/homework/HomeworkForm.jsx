import { useData } from '../../context/DataContext'
import EntityFormModal from '../common/EntityFormModal'
import { useToast } from '../common/Toast'
import { HOMEWORK_STATUS } from './homework'

const byName = (a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true })

/** Ajout ou modification d'un devoir. item peut déjà contenir la matière ou la date. */
export default function HomeworkForm({ item, onClose }) {
  const { subjects, groups, S, canHomework, saveHomework } = useData()
  const toast = useToast()
  const mine = subjects.filter((s) => canHomework(s.id)).sort(byName)
  return (
    <EntityFormModal
      title={item.id ? 'Modifier le devoir' : 'Nouveau devoir'} onClose={onClose}
      defaults={{ subjectId: '', title: '', description: '', due: '', status: 'todo', groupIds: [], ...item }}
      fields={[
        { name: 'subjectId', label: 'Matière', type: 'select', required: true, full: true, options: mine.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` })), effect: (_, form) => form.setValue('groupIds', []) },
        { name: 'title', label: 'Titre', required: true, full: true, placeholder: 'TP noté, exposé, série 3…' },
        { name: 'description', label: 'Description', type: 'textarea', full: true, placeholder: 'Travail demandé et consignes' },
        { name: 'due', label: 'Date de remise', type: 'date', required: true, half: true },
        { name: 'status', label: 'Statut', type: 'select', required: true, half: true, options: HOMEWORK_STATUS },
        { name: 'groupIds', label: 'Groupes concernés', type: 'checkboxes', chips: true, full: true, hint: 'Aucun choix : toute la matière', empty: 'Choisissez une matière.', options: (v) => (S[v.subjectId]?.groupIds ?? []).map((id) => groups.find((g) => g.id === id)).filter(Boolean).sort(byName).map((g) => ({ value: g.id, label: g.name })) },
      ]}
      onSubmit={(v) => { saveHomework({ ...item, ...v }); onClose(); toast(`Devoir « ${v.title} » enregistré`) }}
    />
  )
}
