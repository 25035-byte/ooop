import { useEffect, useRef, useState } from 'react'

/** Menu déroulant : se ferme au clic extérieur ou avec Échap. */
export default function Popover({ label, trigger, children, className = '', triggerClass = 'btn-icon' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div ref={ref} className="relative">
      <button type="button" className={triggerClass} aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{trigger}</button>
      {open && <div className={`menu-in panel absolute right-0 top-full z-40 mt-1.5 shadow-lg ${className}`}>{children(() => setOpen(false))}</div>}
    </div>
  )
}
