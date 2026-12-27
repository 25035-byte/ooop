import { Link } from 'react-router-dom'

const TONES = {
  violet: 'bg-violet-100/80 text-secondary', blue: 'bg-sky-50 text-sky-700', green: 'bg-emerald-100/80 text-emerald-700',
  red: 'bg-rose-50 text-rose-700', amber: 'bg-amber-50 text-amber-700',
}

export default function StatCard({ icon: Icon, tone = 'violet', label, value, detail, to }) {
  return (
    <Link to={to} className="panel grid grid-cols-[minmax(0,1fr)_auto] content-start gap-x-2 p-3.5 transition hover:-translate-y-0.5 hover:border-violet-300 active:translate-y-0 sm:p-5">
      <span className="text-sm font-semibold text-muted max-sm:col-span-2">{label}</span>
      <span className={`grid size-9 place-items-center rounded-lg max-sm:order-1 sm:row-span-2 sm:size-10 ${TONES[tone]}`}><Icon size={19} /></span>
      <span className="text-[26px] font-extrabold leading-9 tracking-tight sm:mt-1 sm:text-[28px]">{value}</span>
      <span className="col-span-2 mt-1 truncate text-sm text-muted max-sm:order-2">{detail}</span>
    </Link>
  )
}
