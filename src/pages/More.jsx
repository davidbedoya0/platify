import { useNavigate } from 'react-router-dom'
import { Receipt, DollarSign, Landmark, Users, Target, TrendingUp, Calculator, Settings, ChevronRight } from 'lucide-react'

const menuItems = [
  { to: '/incomes', icon: DollarSign, label: 'Ingresos', desc: 'Gestiona tus fuentes de ingreso', color: 'text-emerald' },
  { to: '/fixed-expenses', icon: Receipt, label: 'Gastos fijos', desc: 'Gastos recurrentes mensuales', color: 'text-danger' },
  { to: '/debts', icon: Landmark, label: 'Deudas', desc: 'Deudas y planes de pago', color: 'text-warning' },
  { to: '/personas', icon: Users, label: 'Personas', desc: 'Relaciones financieras', color: 'text-plat-500' },
  { to: '/savings', icon: Target, label: 'Metas de ahorro', desc: 'Objetivos de ahorro', color: 'text-plat-500' },
  { to: '/investments', icon: TrendingUp, label: 'Inversiones', desc: 'Portafolio de inversiones', color: 'text-info' },
  { to: '/budgets', icon: Calculator, label: 'Presupuestos', desc: 'Planificación mensual', color: 'text-dark-300' },
  { to: '/settings', icon: Settings, label: 'Configuración', desc: 'Categorías, exportar datos', color: 'text-dark-400' },
]

export default function More() {
  const navigate = useNavigate()

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-3xl mx-auto">
      <h1 className="text-xl font-bold mb-4 lg:hidden">Más</h1>
      <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
        {menuItems.map(({ to, icon: Icon, label, desc, color }) => (
          <button
            key={to}
            onClick={() => navigate(to)}
            className="w-full glass-card p-4 flex items-center gap-3 text-left hover:bg-dark-700/30 transition-colors"
          >
            <div className={`w-10 h-10 rounded-xl bg-dark-800 flex items-center justify-center ${color}`}>
              <Icon size={20} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-dark-100">{label}</p>
              <p className="text-xs text-dark-500">{desc}</p>
            </div>
            <ChevronRight size={16} className="text-dark-600" />
          </button>
        ))}
      </div>
    </div>
  )
}
