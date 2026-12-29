// Droits sur les devoirs et les séances, partagés par l'interface et le serveur. Aucun import : utilisable des deux côtés.

export const isStaff = (user) => user.role === 'admin' || user.role === 'scolarite'

/** L'enseignant est responsable de la matière ou y assure des séances. */
export const teaches = (user, subject, sessions) => !!user.teacherId && !!subject && (subject.teacherId === user.teacherId || sessions.some((s) => s.subjectId === subject.id && s.teacherId === user.teacherId))

const inGroups = (user, ids) => !ids.length || !user.groupIds?.length || ids.some((id) => user.groupIds.includes(id))

/** Séance qui concerne un étudiant : son niveau, sa spécialité et ses groupes (tous s'il n'en a pas de renseigné). */
export const attends = (user, session, subject) => !!subject && subject.level === user.level && subject.specialties.includes(user.specialty) && inGroups(user, session.groupIds)

/** Matière pour laquelle l'utilisateur peut ajouter un devoir. */
export const canAddHomework = (user, subject, sessions) => !!subject && (isStaff(user) || (user.role === 'enseignant' ? teaches(user, subject, sessions) : subject.level === user.level && subject.specialties.includes(user.specialty)))

export function canSeeHomework(user, h, subject, sessions) {
  if (h.personal) return h.authorId === user.id
  if (isStaff(user)) return true
  if (user.role === 'enseignant') return teaches(user, subject, sessions)
  return h.level === user.level && h.specialties.includes(user.specialty) && inGroups(user, h.groupIds)
}

/** Un étudiant ne modifie que ses devoirs personnels ; il change seulement son propre statut sur les autres. */
export const canEditHomework = (user, h, subject, sessions) => (h.personal ? h.authorId === user.id : user.role !== 'etudiant' && canSeeHomework(user, h, subject, sessions))
