import { cn, formatPercent } from '../lib/utils'

export default function ProgressBar({ current = 0, target = 1, color, showPercent = true, size = 'md', budgetMode = false }) {
  const percent = target > 0 ? Math.min((current / target) * 100, 100) : 0
  const rawPercent = target > 0 ? (current / target) * 100 : 0

  // Para presupuestos: verde < 80%, amarillo 80-99%, rojo >= 100%
  let barColor = color || 'bg-plat-500'
  if (budgetMode) {
    if (rawPercent >= 100) barColor = 'bg-danger'
    else if (rawPercent >= 80) barColor = 'bg-warning'
    else barColor = 'bg-emerald'
  }

  const heights = { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' }

  return (
    <div className="flex items-center gap-3">
      <div className={cn('flex-1 bg-dark-700/50 rounded-full overflow-hidden', heights[size])}>
        <div
          className={cn('h-full rounded-full transition-all duration-500', barColor)}
          style={{ width: `${percent}%` }}
        />
      </div>
      {showPercent && (
        <span className="text-xs text-dark-400 mono w-10 text-right">
          {formatPercent(Math.round(rawPercent))}
        </span>
      )}
    </div>
  )
}
