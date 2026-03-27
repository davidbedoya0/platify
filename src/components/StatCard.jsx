import { cn, formatCurrency } from '../lib/utils'

const typeStyles = {
  income: { text: 'text-income', bg: 'bg-income/8', border: 'border-income/15', glow: 'rgba(16,185,129,0.06)' },
  expense: { text: 'text-expense', bg: 'bg-expense/8', border: 'border-expense/15', glow: 'rgba(239,68,68,0.06)' },
  balance: { text: 'text-info', bg: 'bg-info/8', border: 'border-info/15', glow: 'rgba(59,130,246,0.06)' },
}

export default function StatCard({ icon: Icon, label, amount, type = 'balance' }) {
  const style = typeStyles[type] || typeStyles.balance
  return (
    <div
      className={cn('rounded-2xl p-5 border transition-all', style.border)}
      style={{ background: style.glow }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', style.bg)}>
          <Icon size={15} className={style.text} strokeWidth={2} />
        </div>
        <span className="text-xs font-medium text-text-tertiary">{label}</span>
      </div>
      <p className={cn('mono text-xl font-semibold', style.text)}>
        {formatCurrency(amount)}
      </p>
    </div>
  )
}
