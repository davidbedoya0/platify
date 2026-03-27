import { cn, formatCurrency, formatDate } from '../lib/utils'

export default function AmortizationTable({ schedule = [], currentMonth = -1 }) {
  if (!schedule.length) return null

  return (
    <div className="overflow-x-auto -mx-2">
      <table className="w-full text-sm min-w-[500px]">
        <thead>
          <tr className="text-surface-500 text-xs border-b border-white/[0.06]">
            <th className="text-left py-2 px-2">#</th>
            <th className="text-left py-2 px-2">Fecha</th>
            <th className="text-right py-2 px-2">Cuota</th>
            <th className="text-right py-2 px-2">Interés</th>
            <th className="text-right py-2 px-2">Capital</th>
            <th className="text-right py-2 px-2">Saldo</th>
          </tr>
        </thead>
        <tbody>
          {schedule.map((row, i) => (
            <tr
              key={row.cuotaNum}
              className={cn(
                'border-b border-white/[0.06]',
                i === currentMonth && 'bg-brand-500/10'
              )}
            >
              <td className="py-2 px-2 text-surface-400">{row.cuotaNum}</td>
              <td className="py-2 px-2 text-surface-300">{formatDate(row.fecha)}</td>
              <td className="py-2 px-2 text-right mono text-surface-100">{formatCurrency(row.cuotaTotal)}</td>
              <td className="py-2 px-2 text-right mono text-expense">{formatCurrency(row.interes)}</td>
              <td className="py-2 px-2 text-right mono text-income">{formatCurrency(row.capital)}</td>
              <td className="py-2 px-2 text-right mono text-surface-300">{formatCurrency(row.saldo)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
