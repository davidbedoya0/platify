import { cn } from '../lib/utils'

export default function SubcategoryPicker({ subcategories = [], selectedId, onSelect, type }) {
  const filtered = type ? subcategories.filter(c => c.type === type) : subcategories
  if (!filtered.length) return null

  return (
    <div>
      <label className="block text-sm text-dark-400 mb-2">Subcategoría (opcional)</label>
      <div className="flex flex-wrap gap-2">
        {filtered.map(sub => (
          <button
            type="button"
            key={sub.id}
            onClick={() => onSelect(selectedId === sub.id ? null : sub.id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs transition-all',
              selectedId === sub.id
                ? 'border-plat-500 bg-plat-500/10 text-plat-400 ring-1 ring-plat-500'
                : 'border-dark-700/50 bg-dark-800/50 text-dark-300 hover:border-dark-600'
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
