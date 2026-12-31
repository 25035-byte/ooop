import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react'

const MAP = {
  create: [Plus, 'bg-green-50 text-green-700'], update: [Pencil, 'bg-violet-50 text-violet-700'], delete: [Trash2, 'bg-red-50 text-red-700'],
  alert: [AlertTriangle, 'bg-amber-50 text-amber-700'], conflict: [AlertTriangle, 'bg-amber-50 text-amber-700'],
}
export default function ActivityIcon({ type }) {
  const [Icon, cls] = MAP[type] ?? MAP.update
  return <span className={`grid size-7 shrink-0 place-items-center rounded-md ${cls}`}><Icon size={14} /></span>
}
