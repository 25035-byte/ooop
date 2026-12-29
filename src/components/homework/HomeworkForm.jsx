import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import EntityFormModal from '../common/EntityFormModal'
import { asList } from '../common/FormField'
import { useToast } from '../common/Toast'
import { specialtiesOf, specialtyText } from '../subjects/fields'
import { EXAM, HOMEWORK_STATUS, HOMEWORK_TYPES, isExam, todayKey } from './homework'

const byName = (a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true })

/** Ajout ou modification d'un devoir. item peut déjà contenir la matière ou la date. */
export default function HomeworkForm({ item, onClose }) {
  const { user } = useAuth()
  const { subjects, groups, S, canHomework, saveHomework } = useData()
  const toast = useToast()
  const student = user.role === 'etudiant'
  const mine = subjects.filter((s) => canHomework(s.id)).sort(byName)
  const all = (id) => (S[id] ? specialtiesOf(S[id]) : [])
  return (
    <EntityFormModal
      title={item.id ? 'Modifier le devoir' : student ? 'Ajouter un devoir personnel' : 'Ajouter un devoir'} onClose={onClose}
      defaults={{ subjectId: '', type: '', title: '', description: '', published: item.id ? '' : todayKey(), due: '', start: '', end: '', status: 'todo', specialties: all(item.subjectId), groupIds: [], ...item }}
      fields={[
        { name: 'subjectId', label: 'Matière', type: 'select', required: true, full: true, options: mine.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` })),
          hint: (v) => [S[v.subjectId] && `Niveau ${S[v.subjectId].level} · ${specialtyText(S[v.subjectId])}`, student && 'Ce devoir ne sera visible que par vous'].filter(Boolean).join('. ') || 'Le niveau et les spécialités viennent de la matière',
          effect: (id, form) => { form.setValue('groupIds', []); form.setValue('specialties', all(id), { shouldValidate: form.formState.isSubmitted }) } },
        { name: 'title', label: 'Titre', required: true, full: true, maxLength: 190, placeholder: 'TP noté, exposé, série 3…' },
        { name: 'type', label: 'Type', type: 'select', required: true, half: true, options: HOMEWORK_TYPES },
        { name: 'status', label: 'Statut', type: 'select', required: true, half: true, options: HOMEWORK_STATUS, hint: 'Pour vous seulement', when: (v) => !isExam(v) },
        { name: 'description', label: 'Description et consignes', type: 'textarea', rows: 3, full: true, placeholder: 'Travail demandé, format du rendu…' },
        { name: 'published', label: 'Publié le', type: 'date', required: true, half: true },
        { name: 'due', label: (v) => (isExam(v) ? "Date de l'épreuve" : 'Date limite'), type: 'date', required: true, half: true, rules: { validate: (due, v) => !v.published || due >= v.published || 'Avant la date de publication' } },
        { name: 'start', label: 'Début', type: 'time', required: true, half: true, when: isExam },
        { name: 'end', label: 'Fin', type: 'time', required: true, half: true, when: isExam, rules: { validate: (end, v) => end > v.start || 'Après le début' } },
        ...(student ? [] : [
          { name: 'specialties', label: 'Spécialités concernées', type: 'checkboxes', chips: true, required: true, full: true, empty: 'Choisissez une matière.', options: (v) => all(v.subjectId), rules: { validate: (v) => asList(v).length > 0 || 'Cochez au moins une spécialité' } },
          { name: 'groupIds', label: 'Groupes concernés', type: 'checkboxes', chips: true, full: true, hint: 'Aucun choix : tous les groupes', when: (v) => S[v.subjectId]?.groupIds.length > 0, options: (v) => (S[v.subjectId]?.groupIds ?? []).map((id) => groups.find((g) => g.id === id)).filter(Boolean).sort(byName).map((g) => ({ value: g.id, label: g.name })) },
        ]),
      ]}
      onSubmit={(v) => {
        const exam = v.type === EXAM
        saveHomework({ ...item, ...v, status: exam ? '' : v.status, start: exam ? v.start : '', end: exam ? v.end : '' })
        onClose(); toast(`Devoir « ${v.title} » enregistré`)
      }}
    />
  )
}
