import { NavLink } from 'react-router-dom'
import {
  Home, Wallet, Clock, PlusCircle,
  DollarSign, Receipt, Landmark, Target, TrendingUp,
  Calculator, Settings, Users
} from 'lucide-react'
import { cn } from '../lib/utils'

const sections = [
  {
    label: null,
    items: [
      { to: '/', icon: Home, label: 'Dashboard' },
      { to: '/accounts', icon: Wallet, label: 'Cuentas' },
      { to: '/history', icon: Clock, label: 'Historial' },
      { to: '/add/expense', icon: PlusCircle, label: 'Registrar' },
    ],
  },
  {
    label: 'Planificación',
    items: [
      { to: '/incomes', icon: DollarSign, label: 'Ingresos' },
      { to: '/fixed-expenses', icon: Receipt, label: 'Gastos fijos' },
      { to: '/debts', icon: Landmark, label: 'Deudas' },
      { to: '/personas', icon: Users, label: 'Personas' },
      { to: '/savings', icon: Target, label: 'Metas de ahorro' },
      { to: '/investments', icon: TrendingUp, label: 'Inversiones' },
    ],
  },
  {
    label: null,
    items: [
      { to: '/budgets', icon: Calculator, label: 'Presupuestos', highlight: true },
    ],
  },
  {
    label: null,
    items: [
      { to: '/settings', icon: Settings, label: 'Configuración' },
    ],
  },
]

export default function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 h-full bg-dark-900 border-r border-dark-700/50 overflow-y-auto">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-dark-700/30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-plat-500 flex items-center justify-center">
            <span className="text-dark-900 font-bold text-lg">P</span>
          </div>
          <span className="text-lg font-bold text-dark-100">Platify</span>
        </div>
      </div>

      {/* Navegación */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {sections.map((section, si) => (
          <div key={si}>
            {section.label && (
              <p className="px-3 pt-5 pb-2 text-[10px] uppercase tracking-wider text-dark-600 font-semibold">
                {section.label}
              </p>
            )}
            {si === 2 && <div className="my-3 border-t border-dark-700/30" />}
            {section.items.map(({ to, icon: Icon, label, highlight }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all group',
                  highlight && !isActive && 'bg-plat-500/5 border border-plat-500/20 text-plat-400 hover:bg-plat-500/10',
                  highlight && isActive && 'bg-plat-500/15 border border-plat-500/40 text-plat-500',
                  !highlight && isActive && 'bg-dark-800 text-plat-500',
                  !highlight && !isActive && 'text-dark-400 hover:text-dark-200 hover:bg-dark-800/50',
                )}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span className="font-medium">{label}</span>
                {highlight && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-plat-500" />
                )}
              </NavLink>
            ))}
            {si === 2 && <div className="my-3 border-t border-dark-700/30" />}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-dark-700/30">
        <p className="text-[10px] text-dark-600">Platify v1.0</p>
      </div>
    </aside>
  )
}
