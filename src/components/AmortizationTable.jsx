import { cn, formatCurrency, formatDate } from '../lib/utils'

export default function AmortizationTable({ schedule = [], currentMonth = -1 }) {
  if (!schedule.length) return null

  return (
    <div className="overflow-x-auto -mx-2">
      <table className="w-full text-sm min-w-[500px]">
        <thead>
          <tr className="text-dark-500 text-xs border-b border-dark-700/50">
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
                'border-b border-dark-700/30',
                i === currentMonth && 'bg-plat-500/10'
              )}
            >
              <td className="py-2 px-2 text-dark-400">{row.cuotaNum}</td>
              <td className="py-2 px-2 text-dark-300">{formatDate(row.fecha)}</td>
              <td className="py-2 px-2 text-right mono text-dark-100">{formatCurrency(row.cuotaTotal)}</td>
              <td className="py-2 px-2 text-right mono text-danger">{formatCurrency(row.interes)}</td>
              <td className="py-2 px-2 text-right mono text-emerald">{formatCurrency(row.capital)}</td>
              <td className="py-2 px-2 text-right mono text-dark-300">{formatCurrency(row.saldo)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
