import { DayChart, RoomOccupancyChart, SessionTypeChart, TeacherLoadChart, ConflictChart } from '../common/charts'
import { roomOccupancy, teacherLoad } from '../../utils/scheduling'

/** Graphiques du tableau de bord, chargés seulement quand on arrive à leur hauteur. */
export default function Statistics({ sessions, rooms, teachers, conflicts }) {
  return (
    <div className="grid min-w-0 gap-3 sm:gap-5 lg:grid-cols-3">
      <DayChart sessions={sessions} className="lg:col-span-2" />
      <SessionTypeChart sessions={sessions} />
      <RoomOccupancyChart data={roomOccupancy(sessions, rooms)} />
      <TeacherLoadChart data={teacherLoad(sessions, teachers)} className={conflicts.length ? '' : 'lg:col-span-2'} />
      {conflicts.length > 0 && <ConflictChart conflicts={conflicts} />}
    </div>
  )
}
