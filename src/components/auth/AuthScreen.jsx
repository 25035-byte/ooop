import SupnumLogo from '../common/SupnumLogo'
import ThemeToggle from '../common/ThemeToggle'

/** Cadre des écrans d'accès : bandeau court puis formulaire, sans carte sur téléphone pour laisser toute la largeur aux champs. */
export default function AuthScreen({ title, text, children }) {
  return (
    <main className="page-in min-h-dvh pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)] sm:grid sm:place-items-center sm:p-6">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center gap-3 px-4 py-3 sm:px-0 sm:pb-4">
          <SupnumLogo size={64} className="size-16 shrink-0" />
          <p className="mr-auto min-w-0 leading-tight"><span className="block text-lg font-bold tracking-tight">OptiPlan</span><span className="block text-sm text-muted">Institut Supérieur du Numérique</span></p>
          <ThemeToggle />
        </div>
        <section className="border-t border-line px-4 pt-5 sm:rounded-xl sm:border sm:bg-surface sm:p-6">
          <h1 className="text-[22px] font-bold leading-7 tracking-tight">{title}</h1>
          {text && <p className="mt-1 text-muted">{text}</p>}
          <div className="mt-5">{children}</div>
        </section>
      </div>
    </main>
  )
}
