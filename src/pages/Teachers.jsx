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
  const departments = [...new Set(teachers.map((t) => t.department))].sort()
  return <>
    <ResourcePage
      collection="teachers" one="enseignant" onOpen={setProfile}
      searchText={(t) => `${t.name} ${t.email} ${t.department} ${t.grade}`}
      filters={[{ key: 'department', label: 'Département', options: departments, test: (t, v) => t.department === v }, { key: 'grade', label: 'Grade', options: GRADES, test: (t, v) => t.grade === v }]}
      blank={{ name: '', email: '', phone: '', department: '', grade: '', maxHours: 12, unavailable: [] }}
      fields={[
        { name: 'name', label: 'Nom complet', required: true, full: true }, { name: 'email', label: 'E-mail', type: 'email', required: true }, { name: 'phone', label: 'Téléphone', type: 'tel' },
        { name: 'department', label: 'Département', required: true }, { name: 'grade', label: 'Grade', type: 'select', options: GRADES, required: true },
        { name: 'maxHours', label: 'Charge maximale (h / semaine)', type: 'number', required: true, min: 1, rules: { min: { value: 1, message: 'Minimum 1 h' }, max: { value: 40, message: 'Maximum 40 h' } } },
      ]}
      columns={[
        { key: 'name', label: 'Enseignant', render: (t) => <><span className="block font-medium">{t.name}</span><span className="block text-[13px] text-muted">{t.email}</span></> },
        { key: 'department', label: 'Département' }, { key: 'grade', label: 'Grade' },
        { key: 'load', label: 'Charge / sem.', sort: load, render: (t) => { const h = load(t); return <div className="max-w-36"><span className={`text-[13px] tabular-nums ${h > t.maxHours ? 'font-medium text-danger' : ''}`}>{fmt(h)} / {fmt(t.maxHours)} h</span><Meter value={h} max={t.maxHours} over={h > t.maxHours} label={`Charge de ${t.name}`} /></div> } },
        { key: 'free', label: 'Disponibilité', sort: free, render: (t) => { const n = free(t); return <Badge tone={n > 10 ? 'green' : n ? 'orange' : 'red'}>{plural(n, 'créneau libre', 'créneaux libres')}</Badge> } },
      ]}
      extraActions={(t) => <button type="button" className="btn-icon" title="Profil" aria-label={`Profil de ${t.name}`} onClick={() => setProfile(t)}><Eye size={16} /></button>}
    />
    {profile && <TeacherProfile id={profile.id} onClose={() => setProfile(null)} />}
  </>
}
