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
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Mobile: bottom sheet / Desktop: centered modal */}
      <div className="absolute bottom-0 left-0 right-0 lg:static lg:flex lg:items-center lg:justify-center lg:h-full">
        <div className="bg-dark-800 rounded-t-2xl lg:rounded-2xl max-h-[90vh] overflow-hidden sheet-enter lg:max-w-lg lg:w-full lg:mx-4 relative">
          {/* Drag handle (mobile) */}
          <div className="flex justify-center pt-3 lg:hidden">
            <div className="w-10 h-1 rounded-full bg-dark-600" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-lg font-semibold text-dark-100">{title}</h2>
            <button onClick={onClose} className="text-dark-500 hover:text-dark-300 p-1">
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="px-5 pb-6 overflow-y-auto max-h-[calc(90vh-5rem)]">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
