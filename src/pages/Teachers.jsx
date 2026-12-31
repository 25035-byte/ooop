import { useState } from 'react'
import { Eye } from 'lucide-react'
import ResourcePage from '../components/common/ResourcePage'
import { Badge, Meter } from '../components/common/ui'
import TeacherProfile from '../components/teachers/TeacherProfile'
import { useData } from '../context/DataContext'
import { GRADES } from '../data/mockData'
import { DAYS, SLOTS, fmt, hoursOf, plural, slotKey } from '../utils/scheduling'

export default function Teachers() {
  const { sessions, teachers } = useData()
  const [profile, setProfile] = useState(null)
  const load = (t) => hoursOf(sessions.filter((s) => s.teacherId === t.id))
  const free = (t) => DAYS.length * SLOTS.length - new Set([...t.unavailable, ...sessions.filter((s) => s.teacherId === t.id).map((s) => slotKey(s.day, s.slot))]).size
  const departments = [...new Set(teachers.map((t) => t.department).filter(Boolean))].sort()
  return <>
    <ResourcePage
      collection="teachers" one="enseignant" onOpen={setProfile}
      searchText={(t) => `${t.name} ${t.email} ${t.department} ${t.grade}`}
      filters={[{ key: 'department', label: 'Département', options: departments, test: (t, v) => t.department === v }, { key: 'grade', label: 'Grade', options: GRADES, test: (t, v) => t.grade === v }]}
      blank={{ name: '', email: '', phone: '', department: '', grade: '', maxHours: null, unavailable: [] }}
      fields={[
        { name: 'name', label: 'Nom complet', required: true, full: true }, { name: 'email', label: 'E-mail', type: 'email' }, { name: 'phone', label: 'Téléphone', type: 'tel' },
        { name: 'department', label: 'Département' }, { name: 'grade', label: 'Grade', type: 'select', options: GRADES },
        { name: 'maxHours', label: 'Charge maximale (h / semaine)', type: 'number', min: 1, rules: { min: { value: 1, message: 'Minimum 1 h' }, max: { value: 40, message: 'Maximum 40 h' } } },
      ]}
      columns={[
        { key: 'name', label: 'Enseignant', render: (t) => <><span className="block font-medium">{t.name}</span><span className="block text-sm text-muted">{t.email || 'E-mail non renseigné'}</span></> },
        { key: 'department', label: 'Département', render: (t) => t.department || '—' }, { key: 'grade', label: 'Grade', render: (t) => t.grade || '—' },
        { key: 'load', brief: true, label: 'Charge / sem.', sort: load, render: (t) => { const h = load(t); if (!t.maxHours) return <span className="tabular-nums">{fmt(h)} h</span>; return <div className="max-w-36"><span className={`text-sm tabular-nums ${h > t.maxHours ? 'font-medium text-danger' : ''}`}>{fmt(h)} / {fmt(t.maxHours)} h</span><Meter value={h} max={t.maxHours} over={h > t.maxHours} label={`Charge de ${t.name}`} /></div> } },
        { key: 'free', label: 'Disponibilité', sort: free, render: (t) => { const n = free(t); return <Badge tone={n > 10 ? 'green' : n ? 'orange' : 'red'}>{plural(n, 'créneau libre', 'créneaux libres')}</Badge> } },
      ]}
      extraActions={(t) => <button type="button" className="btn-icon" title="Profil" aria-label={`Profil de ${t.name}`} onClick={() => setProfile(t)}><Eye size={16} /></button>}
    />
    {profile && <TeacherProfile id={profile.id} onClose={() => setProfile(null)} />}
  </>
}
