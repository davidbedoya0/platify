import { cn, formatPercent } from '../lib/utils'

export default function ProgressBar({ current = 0, target = 1, color, showPercent = true, size = 'md', budgetMode = false }) {
  const percent = target > 0 ? Math.min((current / target) * 100, 100) : 0
  const rawPercent = target > 0 ? (current / target) * 100 : 0

  let barColor = color || 'bg-brand-500'
  if (budgetMode) {
    if (rawPercent >= 100) barColor = 'bg-expense'
    else if (rawPercent >= 80) barColor = 'bg-warning'
    else barColor = 'bg-income'
  }

  const heights = { sm: 'h-1', md: 'h-2', lg: 'h-3' }

  return (
    <div className="flex items-center gap-3">
      <div className={cn('flex-1 bg-white/[0.06] rounded-full overflow-hidden', heights[size])}>
        <div
          className={cn('h-full rounded-full transition-all duration-500', barColor)}
          style={{ width: `${percent}%` }}
        />
      </div>
      {showPercent && (
        <span className="text-[11px] text-surface-300 mono w-10 text-right">
          {formatPercent(Math.round(rawPercent))}
        </span>
      )}
    </div>
  )
}
