import { createContext, useCallback, useContext, useState } from 'react'
import { AlertTriangle, CheckCircle2, X, XCircle } from 'lucide-react'

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

const ICONS = {
  success: <CheckCircle2 size={18} className="text-[#4ade80]" />,
  warning: <AlertTriangle size={18} className="text-[#fbbf24]" />,
  error: <XCircle size={18} className="text-[#f87171]" />,
}
let seq = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const close = (id) => setToasts((t) => t.filter((x) => x.id !== id))
  const toast = useCallback((message, type = 'success') => {
    const id = ++seq
    setToasts((t) => [...t.slice(-2), { id, message, type }])
    setTimeout(() => close(id), 4500)
  }, [])
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div aria-live="polite" className="no-print fixed inset-x-3 max-md:top-[calc(4.25rem+env(safe-area-inset-top))] md:inset-x-4 md:bottom-4 z-50 flex flex-col items-end gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className="toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg bg-[#16204a] ring-1 ring-white/10 py-1.5 pl-4 pr-1 text-white shadow-lg">
            <span className="shrink-0">{ICONS[t.type]}</span>
            <p className="flex-1 text-base">{t.message}</p>
            <button type="button" onClick={() => close(t.id)} aria-label="Fermer la notification" className="grid size-11 shrink-0 place-items-center rounded text-white/60 hover:text-white"><X size={16} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
