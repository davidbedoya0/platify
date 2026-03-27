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
  success: 'bg-income/15 border-income/25 text-income',
  error: 'bg-expense/15 border-expense/25 text-expense',
  info: 'bg-info/15 border-info/25 text-info',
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
            'toast-enter flex items-center gap-2.5 px-4 py-3 rounded-lg border text-sm max-w-sm pointer-events-auto shadow-xl shadow-black/30',
            colors[toast.type]
          )}>
            <Icon size={16} strokeWidth={2} />
            <span className="font-medium">{toast.message}</span>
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
