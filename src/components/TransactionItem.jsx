import { cn, formatCurrency, formatDate, getTransactionSign, getTransactionColor } from '../lib/utils'
import { Landmark } from 'lucide-react'

export default function TransactionItem({ transaction, onClick }) {
  const { amount, type, description, date, category, subcategory, account, debt } = transaction
  const sign = getTransactionSign(type)
  const color = getTransactionColor(type)
  const isDebtLinked = !!debt

  return (
    <button
      onClick={() => onClick?.(transaction)}
      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-bg-surface/50 rounded-xl transition-colors text-left cursor-pointer group"
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0"
        style={{ backgroundColor: isDebtLinked ? 'rgba(99,102,241,0.1)' : (category?.color || '#64748b') + '15' }}
      >
        {isDebtLinked
          ? <Landmark size={15} className="text-transfer" />
          : category?.icon
            ? <span className="text-base">{category.icon}</span>
            : <span className="text-base">📦</span>
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-text-primary truncate font-medium">
          {description || category?.name || 'Sin descripción'}
        </p>
        <p className="text-xs text-text-muted truncate mt-0.5">
          {account?.name && <span>{account.name}</span>}
          {date && <span> · {formatDate(date)}</span>}
          {isDebtLinked && <span className="text-transfer"> · {debt.name}</span>}
          {subcategory && <span> · {subcategory.name}</span>}
        </p>
      </div>
      <span className={cn('mono text-sm whitespace-nowrap', color)}>
        {sign}{formatCurrency(amount)}
      </span>
    </button>
  )
}
