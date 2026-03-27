import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { cn } from '../lib/utils'

export default function CategoryFilter({ categories = [], selectedIds = [], onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  const allSelected = selectedIds.length === categories.length
  const noneSelected = selectedIds.length === 0
  const count = allSelected ? categories.length : selectedIds.length

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  function toggleCategory(id) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter(i => i !== id))
    } else {
      onChange([...selectedIds, id])
    }
  }

  function selectAll() { onChange(categories.map(c => c.id)) }
  function selectNone() { onChange([]) }

  if (!categories.length) return null

  const summaryText = allSelected
    ? 'Todas'
    : noneSelected
      ? 'Ninguna'
      : count === 1
        ? categories.find(c => selectedIds.includes(c.id))?.name || '1 cat.'
        : `${count} categorías`

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer',
          open ? 'border-brand-500/40 text-brand-400 bg-brand-500/5' : 'border-white/[0.08] text-surface-300 hover:border-white/[0.15]'
        )}
      >
        <span className="truncate max-w-[140px]">{summaryText}</span>
        <ChevronDown size={13} className={cn('transition-transform shrink-0', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 right-0 w-60 bg-surface-700 border border-white/[0.1] rounded-lg shadow-2xl shadow-black/40 overflow-hidden modal-enter">
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.06]">
            <span className="text-[11px] text-surface-400 font-medium">Filtrar</span>
            <div className="flex gap-2">
              <button onClick={selectAll} className="text-[11px] text-brand-500 hover:text-brand-400 cursor-pointer">Todas</button>
              <span className="text-surface-500">·</span>
              <button onClick={selectNone} className="text-[11px] text-surface-400 hover:text-surface-300 cursor-pointer">Ninguna</button>
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto py-1">
            {categories.map(cat => {
              const isSelected = selectedIds.includes(cat.id)
              return (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-white/[0.04] transition-colors text-left cursor-pointer"
                >
                  <div
                    className={cn(
                      'w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors',
                      isSelected ? 'border-brand-500 bg-brand-500' : 'border-surface-500 bg-transparent'
                    )}
                  >
                    {isSelected && <Check size={9} className="text-white" strokeWidth={3} />}
                  </div>
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color || '#64748b' }}
                  />
                  <span className={cn('text-xs truncate', isSelected ? 'text-surface-100' : 'text-surface-400')}>
                    {cat.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
