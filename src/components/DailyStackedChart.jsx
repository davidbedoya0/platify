import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { formatCurrency, formatCompact } from '../lib/utils'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-overlay border border-border-default rounded-xl px-3 py-2.5 text-xs shadow-xl shadow-black/40">
      <p className="text-text-secondary font-semibold mb-1.5">Día {label}</p>
      {payload.filter(p => p.value > 0).map((p, i) => (
        <p key={i} className="flex items-center gap-1.5 py-0.5" style={{ color: p.color }}>
          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: p.color }} />
          {p.name}: <span className="mono">{formatCurrency(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

export default function DailyStackedChart({ data = [], categoryKeys = [] }) {
  if (!data.length || !categoryKeys.length) return null

  return (
    <div className="w-full h-56">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#6b7280', fontSize: 10 }}
            interval={Math.ceil(data.length / 12)}
          />
          <YAxis
            hide={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#6b7280', fontSize: 10 }}
            tickFormatter={formatCompact}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
          <Legend
            wrapperStyle={{ fontSize: 11, color: '#9ca3af' }}
            iconType="circle"
            iconSize={7}
          />
          {categoryKeys.map(cat => (
            <Bar
              key={cat.name}
              dataKey={cat.name}
              stackId="a"
              fill={cat.color}
              radius={[0, 0, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
