import { cn, formatCurrency, formatDate, getTransactionSign, getTransactionColor } from '../lib/utils'

export default function TransactionItem({ transaction, onClick }) {
  const { amount, type, description, date, category, subcategory, account, debt } = transaction
  const sign = getTransactionSign(type)
  const color = getTransactionColor(type)
  const isDebtLinked = !!debt

  return (
    <button
      onClick={() => onClick?.(transaction)}
      className="w-full flex items-center gap-3 p-3 hover:bg-dark-800/50 rounded-xl transition-colors text-left"
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
        style={{ backgroundColor: isDebtLinked ? '#8b5cf620' : (category?.color || '#64748b') + '20' }}
      >
        {isDebtLinked ? '🏦' : (category?.icon || '📦')}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-dark-100 truncate">
          {description || category?.name || 'Sin descripción'}
        </p>
        <p className="text-xs text-dark-500">
          {account?.name} · {formatDate(date)}
          {isDebtLinked && <span className="text-plat-500"> · {debt.name}</span>}
          {subcategory && <span className="text-dark-400"> · {subcategory.icon} {subcategory.name}</span>}
        </p>
      </div>
      <span className={cn('mono text-sm whitespace-nowrap', color)}>
        {sign}{formatCurrency(amount)}
      </span>
    </button>
  )
}
