import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { formatCurrency } from '../lib/utils'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.[0]) return null
  return (
    <div className="bg-bg-overlay border border-border-default rounded-xl px-3 py-2 text-xs shadow-xl shadow-black/40">
      <p className="text-text-muted">Día {label}</p>
      <p className="mono text-text-primary font-semibold">{formatCurrency(payload[0].value)}</p>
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
              <stop offset="0%" stopColor="#10B981" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#6b7280', fontSize: 11 }}
          />
          <YAxis hide />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#10B981"
            strokeWidth={2}
            fill="url(#spendGrad)"
          />
          {budget && (
            <ReferenceLine
              y={budget}
              stroke="#f87171"
              strokeDasharray="6 4"
              strokeWidth={1.5}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
