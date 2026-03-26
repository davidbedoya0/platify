import { cn } from '../lib/utils'

export default function CategoryPicker({ categories = [], selectedId, onSelect, type }) {
  const filtered = type ? categories.filter(c => c.type === type) : categories

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
      {filtered.map(cat => (
        <button
          type="button"
          key={cat.id}
          onClick={() => onSelect(cat.id)}
          className={cn(
            'flex flex-col items-center gap-1 p-3 rounded-xl border transition-all text-center',
            selectedId === cat.id
              ? 'border-plat-500 bg-plat-500/10 ring-1 ring-plat-500'
              : 'border-dark-700/50 bg-dark-800/50 hover:border-dark-600'
          )}
        >
          <span className="text-xl">{cat.icon}</span>
          <span className="text-[11px] text-dark-300 leading-tight">{cat.name}</span>
        </button>
      ))}
    </div>
  )
}
