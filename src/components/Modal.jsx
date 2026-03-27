import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export default function Modal({ isOpen, onClose, title, children }) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 z-[100]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      {/* Mobile: bottom sheet / Desktop: centered modal */}
      <div className="absolute bottom-0 left-0 right-0 lg:static lg:flex lg:items-center lg:justify-center lg:h-full">
        <div className="bg-surface-700 border border-white/[0.08] rounded-t-2xl lg:rounded-xl max-h-[90vh] overflow-hidden sheet-enter lg:modal-enter lg:max-w-lg lg:w-full lg:mx-4 relative shadow-2xl shadow-black/40">
          {/* Drag handle (mobile) */}
          <div className="flex justify-center pt-3 lg:hidden">
            <div className="w-10 h-1 rounded-full bg-surface-500" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
            <h2 className="text-base font-semibold text-surface-50">{title}</h2>
            <button onClick={onClose} className="text-surface-400 hover:text-surface-200 p-1 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer">
              <X size={18} />
            </button>
          </div>

          {/* Content */}
          <div className="px-5 py-5 overflow-y-auto max-h-[calc(90vh-5rem)]">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
