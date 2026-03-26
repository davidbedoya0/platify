import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { formatCurrency } from '../lib/utils'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.[0]) return null
  return (
    <div className="glass-card px-3 py-2 text-xs">
      <p className="text-dark-400">{label}</p>
      <p className="mono text-dark-100">{formatCurrency(payload[0].value)}</p>
    </div>
  )
}

export default function SpendingTrend({ data = [], budget }) {
  if (!data.length) return null

  return (
    <div className="w-full h-48">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 0 }}>
          <defs>
            <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
          <YAxis hide />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#22c55e"
            strokeWidth={2}
            fill="url(#spendGrad)"
          />
          {budget && (
            <ReferenceLine
              y={budget}
              stroke="#ef4444"
              strokeDasharray="6 4"
              strokeWidth={1.5}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
