import { formatCurrency, cn } from '../lib/utils'

export default function BudgetCompare({ items = [], isIncome = false }) {
  const totals = items.reduce((acc, i) => ({
    budgeted: acc.budgeted + (i.budgeted || 0),
    executed: acc.executed + (i.executed || 0),
  }), { budgeted: 0, executed: 0 })

  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const pct = item.budgeted > 0 ? (item.executed / item.budgeted) * 100 : 0
        const diff = item.executed - item.budgeted
        const barColor = isIncome
          ? (pct >= 100 ? 'bg-emerald' : pct >= 80 ? 'bg-emerald/70' : 'bg-warning')
          : (pct >= 100 ? 'bg-danger' : pct >= 80 ? 'bg-warning' : 'bg-emerald')
        return (
          <div key={i} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-dark-300 truncate">
                {item.categoryIcon && `${item.categoryIcon} `}{item.label}
              </span>
              <div className="flex gap-3 text-xs shrink-0">
                <span className="text-dark-500 mono">{formatCurrency(item.budgeted)}</span>
                <span className={cn('mono', isIncome
                  ? (pct >= 100 ? 'text-emerald' : 'text-warning')
                  : (pct >= 100 ? 'text-danger' : 'text-emerald')
                )}>
                  {formatCurrency(item.executed)}
                </span>
              </div>
            </div>
            <div className="h-1.5 bg-dark-700/50 rounded-full overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all', barColor)}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
            {/* Mostrar diferencia si hay ejecución */}
            {item.executed > 0 && item.budgeted > 0 && (
              <div className="flex justify-end">
                <span className={cn('text-[10px] mono',
                  isIncome
                    ? (diff >= 0 ? 'text-emerald' : 'text-warning')
                    : (diff > 0 ? 'text-danger' : 'text-emerald')
                )}>
                  {isIncome
                    ? (diff >= 0 ? `+${formatCurrency(diff)}` : `Falta ${formatCurrency(Math.abs(diff))}`)
                    : (diff > 0 ? `Excede ${formatCurrency(diff)}` : `Quedan ${formatCurrency(Math.abs(diff))}`)
                  }
                </span>
              </div>
            )}
          </div>
        )
      })}

      {/* Totales */}
      <div className="border-t border-dark-700/50 pt-3 flex justify-between">
        <span className="text-sm font-semibold text-dark-200">Total</span>
        <div className="flex gap-3 text-xs">
          <span className="text-dark-400 mono">{formatCurrency(totals.budgeted)}</span>
          <span className={cn('mono font-semibold',
            isIncome
              ? (totals.executed >= totals.budgeted ? 'text-emerald' : 'text-warning')
              : (totals.executed > totals.budgeted ? 'text-danger' : 'text-emerald')
          )}>
            {formatCurrency(totals.executed)}
          </span>
        </div>
      </div>
    </div>
  )
}
