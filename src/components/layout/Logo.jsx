import SupnumLogo from '../common/SupnumLogo'

/** Logo SupNum avec le nom de l'application. Menu réduit : symbole seul, lisible en petit. */
export default function Logo({ compact, phone }) {
  if (compact) return <SupnumLogo small size={52} className="size-12 md:size-13" />
  // En-tête du téléphone : logo complet, à côté du titre de la page
  if (phone) return <SupnumLogo size={52} className="size-13" />
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <SupnumLogo size={72} className="size-18 shrink-0" />
      <span className="min-w-0 leading-tight"><span className="block text-[17px] font-bold tracking-tight text-ink">OptiPlan</span><span className="block text-sm text-muted">Planification académique</span></span>
    </span>
  )
}
