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
            'flex flex-col items-center gap-1 p-3 rounded-xl border transition-all text-center cursor-pointer',
            selectedId === cat.id
              ? 'border-brand-500 bg-brand-500/10 ring-1 ring-brand-500'
              : 'border-white/[0.06] bg-surface-800/50 hover:border-white/[0.08]'
          )}
        >
          <span className="text-xl">{cat.icon}</span>
          <span className="text-[11px] text-surface-400 leading-tight">{cat.name}</span>
        </button>
      ))}
    </div>
  )
}
