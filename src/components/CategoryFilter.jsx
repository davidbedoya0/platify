import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { cn } from '../lib/utils'

export default function CategoryFilter({ categories = [], selectedIds = [], onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  const allSelected = selectedIds.length === categories.length
  const noneSelected = selectedIds.length === 0
  const count = allSelected ? categories.length : selectedIds.length

  // Close on click outside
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

  function selectAll() {
    onChange(categories.map(c => c.id))
  }

  function selectNone() {
    onChange([])
  }

  if (!categories.length) return null

  // Summary text
  const summaryText = allSelected
    ? 'Todas las categorías'
    : noneSelected
      ? 'Ninguna seleccionada'
      : count === 1
        ? categories.find(c => selectedIds.includes(c.id))?.name || '1 categoría'
        : `${count} categorías`

  return (
    <div ref={ref} className="relative">
      {/* Trigger button */}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'flex items-center gap-2 px-3 py-1.5 text-xs rounded-xl border transition-colors',
          open ? 'border-plat-500 text-plat-400' : 'border-dark-700 text-dark-400 hover:border-dark-600'
        )}
      >
        <span className="truncate max-w-[180px]">{summaryText}</span>
        <ChevronDown size={14} className={cn('transition-transform shrink-0', open && 'rotate-180')} />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-2 left-0 w-64 bg-dark-800 border border-dark-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header actions */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-dark-700/50">
            <span className="text-[11px] text-dark-500">Filtrar categorías</span>
            <div className="flex gap-2">
              <button onClick={selectAll} className="text-[11px] text-plat-500 hover:text-plat-400">
                Todas
              </button>
              <span className="text-dark-700">·</span>
              <button onClick={selectNone} className="text-[11px] text-dark-500 hover:text-dark-400">
                Ninguna
              </button>
            </div>
          </div>

          {/* Category list */}
          <div className="max-h-56 overflow-y-auto py-1">
            {categories.map(cat => {
              const isSelected = selectedIds.includes(cat.id)
              return (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-dark-700/40 transition-colors text-left"
                >
                  <div
                    className={cn(
                      'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                      isSelected
                        ? 'border-plat-500 bg-plat-500'
                        : 'border-dark-600 bg-dark-900'
                    )}
                  >
                    {isSelected && <Check size={10} className="text-dark-900" strokeWidth={3} />}
                  </div>
                  <div
                    className="w-5 h-5 rounded-md flex items-center justify-center text-xs shrink-0"
                    style={{ backgroundColor: (cat.color || '#64748b') + '20' }}
                  >
                    {cat.icon}
                  </div>
                  <span className={cn('text-sm truncate', isSelected ? 'text-dark-200' : 'text-dark-500')}>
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
