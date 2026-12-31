import { useEffect, useId, useRef, useState } from 'react'
import { X } from 'lucide-react'

const SM_WIDTHS = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl' }

/** Fenêtre modale (ou panneau latéral avec `side`) basée sur <dialog> : focus piégé, touche Échap et clic extérieur gérés.
 * dirty : demande confirmation avant de fermer ; footer peut être une fonction (close) => boutons.
 */
export default function Modal({ title, subtitle, onClose, children, footer, size = 'md', side = false, dirty = false }) {
  const [asking, setAsking] = useState(false)
  // Saisie en cours : le premier essai demande confirmation, un second Échap ferme
  const close = () => (dirty && !asking ? setAsking(true) : onClose())
  const outside = () => (dirty ? setAsking(true) : onClose())
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d.open) { d.showModal(); d.focus() }
    return () => d.close()
  }, [])
  // iOS ne réduit pas la page quand le clavier s'ouvre : la feuille remonte au-dessus des touches
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const fit = () => { const kb = Math.round(window.innerHeight - vv.height - vv.offsetTop); ref.current?.style.setProperty('--kb', `${vv.scale === 1 && kb > 80 ? kb : 0}px`) }
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit)
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit) }
  }, [])
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      style={{ '--kb': '0px' }}
      onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); close() }}
      onClose={(e) => {
        // Fermeture forcée par le navigateur (deuxième Échap)
        if (e.target !== ref.current || ref.current.open) return
        if (dirty && !asking) { ref.current.showModal(); setAsking(true) } else onClose()
      }}
      onMouseDown={(e) => e.target === ref.current && outside()}
      className={`sheet w-full max-sm:mt-auto max-sm:mb-(--kb) max-sm:max-w-none max-sm:max-h-[calc(100dvh-1.5rem-var(--kb))] max-sm:rounded-t-2xl ${side ? 'side sm:my-0 sm:ml-auto sm:mr-0 sm:h-dvh sm:max-h-none sm:max-w-md' : `sm:m-auto sm:w-[calc(100%-2rem)] ${SM_WIDTHS[size]} sm:max-h-[calc(100dvh-2rem)] sm:rounded-xl`} bg-surface p-0 text-ink outline-none shadow-xl backdrop:bg-black/50`}
    >
      <div className={`flex flex-col max-sm:max-h-[calc(100dvh-1.5rem-var(--kb))] ${side ? 'sm:h-full' : 'sm:max-h-[calc(100dvh-2rem)]'}`}>
        <span aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-300 sm:hidden" />
        <header className="flex items-start gap-4 border-b border-line px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[17px] font-semibold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <button type="button" className="btn-icon -my-1 -mr-2" onClick={close} aria-label="Fermer"><X size={18} /></button>
        </header>
        <div tabIndex={0} role="group" aria-labelledby={titleId} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 outline-none sm:px-6">{children}</div>
        {(footer || asking) && <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-slate-50 px-4 py-3 sm:px-6 pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-sm:[&>.btn-danger]:flex-1 max-sm:[&>.btn-outline]:flex-1 max-sm:[&>.btn-primary]:flex-1">
          {asking ? <>
            <p role="alert" className="w-full font-medium">Abandonner les modifications ? Votre saisie sera perdue.</p>
            <button type="button" className="btn-outline" autoFocus onClick={() => setAsking(false)}>Continuer la saisie</button>
            <button type="button" className="btn-danger" onClick={onClose}>Abandonner</button>
          </> : typeof footer === 'function' ? footer(close) : footer}
        </footer>}
      </div>
    </dialog>
  )
}
