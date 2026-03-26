import { createContext, useContext, useState, useCallback } from 'react'
import { CheckCircle, XCircle, Info } from 'lucide-react'
import { cn } from '../lib/utils'

const ToastContext = createContext(null)

const icons = {
  success: CheckCircle,
  error: XCircle,
  info: Info,
}

const colors = {
  success: 'bg-emerald/20 border-emerald/30 text-emerald',
  error: 'bg-danger/20 border-danger/30 text-danger',
  info: 'bg-info/20 border-info/30 text-info',
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const Icon = toast ? icons[toast.type] || icons.info : null

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-8 left-4 right-4 z-[200] flex justify-center pointer-events-none">
          <div className={cn(
            'toast-enter flex items-center gap-2 px-4 py-3 rounded-xl border backdrop-blur-lg text-sm max-w-sm pointer-events-auto',
            colors[toast.type]
          )}>
            <Icon size={18} />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
