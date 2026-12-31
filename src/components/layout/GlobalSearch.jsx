import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, CalendarDays, ClipboardList, DoorOpen, GraduationCap, UserRound, Users } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { DAYS, groupText, matches } from '../../utils/scheduling'
import { dateOf, shortDate } from '../../utils/weeks'
import SearchBar from '../common/SearchBar'
import { navFor } from './nav'

/** Recherche globale : pages, enseignants, salles, matières, groupes et séances. */
export default function GlobalSearch({ autoFocus, onDone, className }) {
  const { teachers, rooms, subjects, groups, students, yearSessions: sessions, homework, T, S, G, R } = useData()
  const { user } = useAuth()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const box = useRef(null)

  const results = useMemo(() => {
    if (!q.trim()) return []
    const pick = (list, max, text, map) => list.filter((x) => matches(text(x), q)).slice(0, max).map(map)
    const link = (path, name) => `${path}?q=${encodeURIComponent(name)}`
    return [
      ...pick(navFor(user.role), 3, (p) => p.label, (p) => ({ icon: p.icon, title: p.label, sub: 'Page', to: p.path })),
      ...pick(teachers, 4, (t) => `${t.name} ${t.department}`, (t) => ({ icon: GraduationCap, title: t.name, sub: ['Enseignant', t.department].filter(Boolean).join(' · '), to: link('/enseignants', t.name) })),
      ...pick(students, 3, (e) => `${e.name} ${e.code}`, (e) => ({ icon: UserRound, title: e.name, sub: `Étudiant · ${G[e.groupId]?.name ?? 'sans groupe'}`, to: link('/etudiants', e.code) })),
      ...pick(groups, 3, (g) => `${g.name} ${g.level}`, (g) => ({ icon: Users, title: g.name, sub: `Groupe · ${g.level}, tronc commun`, to: link('/groupes', g.name) })),
      ...pick(rooms, 3, (r) => `${r.name} ${r.type}`, (r) => ({ icon: DoorOpen, title: r.name, sub: r.capacity ? `Salle · ${r.capacity} places` : `Salle · ${r.type}`, to: link('/salles', r.name) })),
      ...pick(subjects, 3, (s) => `${s.name} ${s.code}`, (s) => ({ icon: BookOpen, title: s.name, sub: `Matière · ${[s.level, s.code].filter(Boolean).join(' · ')}`, to: link('/matieres', s.code) })),
      ...pick(homework, 3, (h) => `${h.title} ${S[h.subjectId]?.name} devoir`, (h) => ({ icon: ClipboardList, title: h.title, sub: `Devoir · ${S[h.subjectId]?.name}, ${shortDate(dateOf(h.due))}`, to: link('/devoirs', h.title) })),
      ...pick(sessions, 4, (s) => `${S[s.subjectId]?.name} ${T[s.teacherId]?.name} ${s.type} ${groupText(s, G)} ${R[s.roomId]?.name}`, (s) => ({ icon: CalendarDays, title: `${S[s.subjectId]?.name} – ${s.type} ${groupText(s, G)}`, sub: `Séance · ${DAYS[s.day]} ${s.slot}${s.week ? `, semaine du ${shortDate(dateOf(s.week))}` : ''}`, to: `/emplois-du-temps?seance=${s.id}` })),
    ]
  }, [q, teachers, rooms, subjects, groups, students, sessions, homework, T, S, G, R, user.role])

  useEffect(() => {
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [])

  const go = (r) => { navigate(r.to); setQ(''); setOpen(false); onDone?.() }
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { setOpen(false); onDone?.() }
    if (!results.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % results.length) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length) }
    if (e.key === 'Enter') { e.preventDefault(); go(results[active] ?? results[0]) }
  }

  return (
    <div ref={box} className={`relative ${className}`}>
      <SearchBar value={q} onChange={(v) => { setQ(v); setOpen(true); setActive(0) }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown} autoFocus={autoFocus}
        placeholder="Rechercher…" label="Recherche globale" role="combobox" aria-expanded={open && !!q} aria-controls="global-results" aria-activedescendant={open && results.length ? `gr-${active}` : undefined} />
      {open && q.trim() && (
        <ul id="global-results" role="listbox" className="menu-in panel absolute right-0 top-full z-40 mt-1.5 max-h-96 w-full min-w-72 overflow-y-auto p-1 shadow-lg">
          {!results.length && <li className="px-3 py-6 text-center text-muted">Aucun résultat pour « {q} »</li>}
          {results.map((r, i) => (
            <li key={r.to + i} id={`gr-${i}`} role="option" aria-selected={i === active} onClick={() => go(r)} onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded px-3 py-2 ${i === active ? 'bg-accent-50' : ''}`}>
              <r.icon size={16} className="shrink-0 text-slate-500" />
              <span className="min-w-0"><span className="block truncate font-medium">{r.title}</span><span className="block truncate text-sm text-muted">{r.sub}</span></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
