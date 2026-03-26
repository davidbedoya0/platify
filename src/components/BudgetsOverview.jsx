import { useMemo } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { formatCurrency, formatCompact, formatMonth } from '../lib/utils'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-dark-800 border border-dark-700 rounded-xl px-3 py-2 text-xs shadow-xl">
      <p className="text-dark-300 font-semibold mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

export default function BudgetsOverview({ budgets = [], budgetItems = {} }) {
  // Construir datos de la gráfica: solo presupuestos principales
  const chartData = useMemo(() => {
    return budgets
      .filter(b => b.is_principal)
      .slice()
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(b => {
        const items = budgetItems[b.id] || []
        const ingresos = items.filter(i => i.type === 'income').reduce((s, i) => s + Number(i.amount), 0)
        const gastos = items.filter(i => i.type !== 'income').reduce((s, i) => s + Number(i.amount), 0)
        return {
          month: formatMonth(b.month),
          rawMonth: b.month,
          Ingresos: ingresos,
          Gastos: gastos,
          Balance: ingresos - gastos,
        }
      })
  }, [budgets, budgetItems])

  // Estadísticas
  const stats = useMemo(() => {
    if (chartData.length === 0) return null
    const avgExpense = chartData.reduce((s, d) => s + d.Gastos, 0) / chartData.length
    const avgIncome = chartData.reduce((s, d) => s + d.Ingresos, 0) / chartData.length
    const avgBalance = chartData.reduce((s, d) => s + d.Balance, 0) / chartData.length
    const mostExpensive = chartData.reduce((max, d) => d.Gastos > max.Gastos ? d : max, chartData[0])
    const positiveMonths = chartData.filter(d => d.Balance >= 0).length
    const adherence = chartData.length > 0 ? Math.round((positiveMonths / chartData.length) * 100) : 0

    return { avgExpense, avgIncome, avgBalance, mostExpensive, adherence, positiveMonths, totalMonths: chartData.length }
  }, [chartData])

  if (budgets.length === 0) return null

  return (
    <div className="space-y-4">
      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="glass-card p-3 text-center">
            <p className="text-[10px] text-dark-500 uppercase tracking-wide">Gasto promedio</p>
            <p className="mono text-sm text-danger mt-1">{formatCurrency(stats.avgExpense)}</p>
          </div>
          <div className="glass-card p-3 text-center">
            <p className="text-[10px] text-dark-500 uppercase tracking-wide">Ingreso promedio</p>
            <p className="mono text-sm text-emerald mt-1">{formatCurrency(stats.avgIncome)}</p>
          </div>
          <div className="glass-card p-3 text-center">
            <p className="text-[10px] text-dark-500 uppercase tracking-wide">Balance promedio</p>
            <p className={`mono text-sm mt-1 ${stats.avgBalance >= 0 ? 'text-emerald' : 'text-danger'}`}>
              {formatCurrency(stats.avgBalance)}
            </p>
          </div>
          <div className="glass-card p-3 text-center">
            <p className="text-[10px] text-dark-500 uppercase tracking-wide">Meses en positivo</p>
            <p className="mono text-sm text-plat-500 mt-1">{stats.positiveMonths}/{stats.totalMonths} ({stats.adherence}%)</p>
          </div>
        </div>
      )}

      {/* Gráfica de evolución */}
      {chartData.length >= 2 && (
        <div className="glass-card p-4">
          <h3 className="text-sm font-semibold text-dark-300 mb-4">Evolución presupuestaria</h3>
          <div className="h-48 lg:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -15, bottom: 5 }}>
                <defs>
                  <linearGradient id="gradIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={formatCompact} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                <Area type="monotone" dataKey="Ingresos" stroke="#22c55e" fill="url(#gradIncome)" strokeWidth={2} />
                <Area type="monotone" dataKey="Gastos" stroke="#ef4444" fill="url(#gradExpense)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Mes más caro */}
      {stats && stats.mostExpensive && chartData.length > 1 && (
        <div className="glass-card p-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] text-dark-500 uppercase tracking-wide">Mes con más gastos</p>
            <p className="text-sm text-dark-200 mt-0.5">{stats.mostExpensive.month}</p>
          </div>
          <p className="mono text-sm text-danger">{formatCurrency(stats.mostExpensive.Gastos)}</p>
        </div>
      )}
    </div>
  )
}
