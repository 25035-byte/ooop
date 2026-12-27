import { createContext, useCallback, useContext, useState } from 'react'
import { AlertTriangle, CheckCircle2, X, XCircle } from 'lucide-react'

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

const ICONS = {
  success: <CheckCircle2 size={18} className="text-green-400" />,
  warning: <AlertTriangle size={18} className="text-amber-400" />,
  error: <XCircle size={18} className="text-red-400" />,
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
      <div aria-live="polite" className="no-print fixed inset-x-4 bottom-4 max-md:bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg bg-slate-900 py-2.5 pl-4 pr-2 text-white shadow-lg">
            <span className="shrink-0">{ICONS[t.type]}</span>
            <p className="flex-1 text-sm">{t.message}</p>
            <button type="button" onClick={() => close(t.id)} aria-label="Fermer la notification" className="rounded p-2 text-slate-400 hover:text-white"><X size={16} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
