import symbol from '../../assets/logo-supnum-symbole.png'
import full from '../../assets/logo-supnum.png'

/** Logo SupNum avec le nom de l'application. Menu réduit : symbole seul, lisible en petit. */
export default function Logo({ compact }) {
  if (compact) return <img src={symbol} alt="SupNum" width="52" height="52" className="size-11 rounded-lg md:size-13" />
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <img src={full} alt="SupNum, Institut Supérieur du Numérique" width="68" height="68" className="size-17 shrink-0" />
      <span className="min-w-0 leading-tight"><span className="block text-[17px] font-bold tracking-tight text-ink">OptiPlan</span><span className="block text-sm text-muted">Planification académique</span></span>
    </span>
  )
}
