import { cn, formatCurrency } from '../lib/utils'

const typeStyles = {
  income: { text: 'text-emerald', bg: 'bg-emerald/10' },
  expense: { text: 'text-danger', bg: 'bg-danger/10' },
  balance: { text: 'text-info', bg: 'bg-info/10' },
}

export default function StatCard({ icon: Icon, label, amount, type = 'balance' }) {
  const style = typeStyles[type] || typeStyles.balance
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', style.bg)}>
          <Icon size={16} className={style.text} />
        </div>
        <span className="text-xs text-dark-500">{label}</span>
      </div>
      <p className={cn('mono text-lg', style.text)}>
        {formatCurrency(amount)}
      </p>
    </div>
  )
}
