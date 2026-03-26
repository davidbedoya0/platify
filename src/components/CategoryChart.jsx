import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { formatCurrency } from '../lib/utils'

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.[0]) return null
  const { name, value } = payload[0]
  return (
    <div className="glass-card px-3 py-2 text-xs">
      <p className="text-dark-300">{name}</p>
      <p className="mono text-dark-100">{formatCurrency(value)}</p>
    </div>
  )
}

function lightenColor(hex, percent) {
  if (!hex || !hex.startsWith('#')) return hex || '#94a3b8'
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, (num >> 16) + Math.round((255 - (num >> 16)) * percent))
  const g = Math.min(255, ((num >> 8) & 0x00ff) + Math.round((255 - ((num >> 8) & 0x00ff)) * percent))
  const b = Math.min(255, (num & 0x0000ff) + Math.round((255 - (num & 0x0000ff)) * percent))
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

export default function CategoryChart({ data = [] }) {
  const total = data.reduce((sum, d) => sum + d.value, 0)

  if (!data.length) return null

  // Inner ring data: categories
  const innerData = data.map(d => ({
    name: d.name,
    value: d.value,
    color: d.color || '#64748b',
  }))

  // Outer ring data: subcategories
  const outerData = []
  data.forEach(cat => {
    const catColor = cat.color || '#64748b'
    if (cat.subcategories && cat.subcategories.length > 0) {
      cat.subcategories.forEach((sub, i) => {
        outerData.push({
          name: sub.name,
          value: sub.value,
          color: lightenColor(catColor, 0.15 + i * 0.1),
        })
      })
      // Remainder without subcategory
      const subTotal = cat.subcategories.reduce((s, sub) => s + sub.value, 0)
      const remainder = cat.value - subTotal
      if (remainder > 0) {
        outerData.push({
          name: `${cat.name} (otro)`,
          value: remainder,
          color: lightenColor(catColor, 0.05),
        })
      }
    } else {
      // No subcategories — fill outer ring with same category
      outerData.push({
        name: cat.name,
        value: cat.value,
        color: lightenColor(catColor, 0.15),
      })
    }
  })

  const hasSubcategories = outerData.some(d => !data.find(c => c.name === d.name))

  return (
    <div className="flex flex-col items-center">
      <div className="w-full h-56 relative">
        <ResponsiveContainer>
          <PieChart>
            {/* Inner ring: categories */}
            <Pie
              data={innerData}
              cx="50%"
              cy="50%"
              innerRadius={hasSubcategories ? 35 : 55}
              outerRadius={hasSubcategories ? 60 : 80}
              paddingAngle={2}
              dataKey="value"
            >
              {innerData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            {/* Outer ring: subcategories (only if there are subcategories) */}
            {hasSubcategories && (
              <Pie
                data={outerData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={85}
                paddingAngle={1}
                dataKey="value"
              >
                {outerData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
            )}
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        {/* Centro */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <p className="text-xs text-dark-500">Total</p>
            <p className="mono text-sm text-dark-100">{formatCurrency(total)}</p>
          </div>
        </div>
      </div>

      {/* Leyenda */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 mt-2 w-full max-w-xs">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
            <span className="text-dark-400 truncate">{d.name}</span>
            <span className="mono text-dark-300 ml-auto">{total > 0 ? Math.round(d.value / total * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}
