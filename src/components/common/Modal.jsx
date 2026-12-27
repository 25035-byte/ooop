import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

const SM_WIDTHS = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl' }

/** Fenêtre modale (ou panneau latéral avec `side`) basée sur <dialog> : focus piégé, touche Échap et clic extérieur gérés. */
export default function Modal({ title, subtitle, onClose, children, footer, size = 'md', side = false }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d.open) { d.showModal(); d.focus() }
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); onClose() }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className={`${side ? 'my-0 ml-auto mr-0 h-dvh max-h-none w-full max-w-md' : `m-auto w-full max-sm:mb-0 max-sm:max-w-none max-sm:rounded-t-2xl sm:w-[calc(100%-2rem)] ${SM_WIDTHS[size]} max-h-[calc(100dvh-2rem)] sm:rounded-2xl`} bg-surface p-0 text-ink outline-none shadow-xl backdrop:bg-slate-900/45`}
    >
      <div className={`flex flex-col ${side ? 'h-full' : 'max-h-[calc(100dvh-2rem)]'}`}>
        <header className="flex items-start gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-base font-semibold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
          <button type="button" className="btn-icon -my-1 -mr-2" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-slate-50 px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-sm:[&>.btn-danger]:flex-1 max-sm:[&>.btn-outline]:flex-1 max-sm:[&>.btn-primary]:flex-1">{footer}</footer>}
      </div>
    </dialog>
  )
}
