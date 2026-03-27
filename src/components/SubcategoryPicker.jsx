import { cn } from '../lib/utils'

export default function SubcategoryPicker({ subcategories = [], selectedId, onSelect, type }) {
  const filtered = type ? subcategories.filter(c => c.type === type) : subcategories
  if (!filtered.length) return null

  return (
    <div>
      <label className="text-xs text-surface-400 font-medium block mb-2">Subcategoría (opcional)</label>
      <div className="flex flex-wrap gap-2">
        {filtered.map(sub => (
          <button
            type="button"
            key={sub.id}
            onClick={() => onSelect(selectedId === sub.id ? null : sub.id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs transition-all cursor-pointer',
              selectedId === sub.id
                ? 'border-brand-500 bg-brand-500/10 text-brand-400 ring-1 ring-brand-500'
                : 'border-white/[0.06] bg-surface-800/50 text-surface-300 hover:border-white/[0.08]'
            )}
          >
            <span>{sub.icon}</span>
            <span>{sub.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
