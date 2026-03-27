import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Wallet, Clock, PlusCircle,
  DollarSign, Receipt, Landmark, Target, TrendingUp,
  Calculator, Settings, Users, ChevronRight
} from 'lucide-react'
import { cn } from '../lib/utils'

const mainNav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/accounts', icon: Wallet, label: 'Cuentas' },
  { to: '/history', icon: Clock, label: 'Historial' },
]

const planNav = [
  { to: '/budgets', icon: Calculator, label: 'Presupuestos' },
  { to: '/incomes', icon: DollarSign, label: 'Ingresos' },
  { to: '/fixed-expenses', icon: Receipt, label: 'Gastos fijos' },
  { to: '/debts', icon: Landmark, label: 'Deudas' },
  { to: '/savings', icon: Target, label: 'Metas de ahorro' },
  { to: '/investments', icon: TrendingUp, label: 'Inversiones' },
  { to: '/personas', icon: Users, label: 'Personas' },
]

export default function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-[260px] shrink-0 h-full bg-surface-800 border-r border-white/[0.06]">
      {/* Logo */}
      <div className="px-5 h-16 flex items-center border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm tracking-tight">P</span>
          </div>
          <span className="text-base font-semibold text-surface-50 tracking-tight">Platify</span>
        </div>
      </div>

      {/* Quick action */}
      <div className="px-4 pt-4 pb-2">
        <NavLink
          to="/add/expense"
          className="flex items-center justify-center gap-2 w-full py-2.5 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          <PlusCircle size={16} strokeWidth={2} />
          <span>Registrar</span>
        </NavLink>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 overflow-y-auto">
        <div className="space-y-0.5">
          {mainNav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all cursor-pointer',
                isActive
                  ? 'bg-white/[0.08] text-surface-50'
                  : 'text-surface-300 hover:text-surface-100 hover:bg-white/[0.04]',
              )}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>

        <div className="my-3 mx-3 border-t border-white/[0.06]" />

        <p className="px-3 pt-1 pb-2 text-[10px] uppercase tracking-[0.08em] text-surface-400 font-semibold">
          Planificación
        </p>

        <div className="space-y-0.5">
          {planNav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all cursor-pointer',
                isActive
                  ? 'bg-white/[0.08] text-surface-50'
                  : 'text-surface-300 hover:text-surface-100 hover:bg-white/[0.04]',
              )}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {to === '/budgets' && (
                <ChevronRight size={14} className="ml-auto text-surface-400" />
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-white/[0.06]">
        <NavLink
          to="/settings"
          className={({ isActive }) => cn(
            'flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all cursor-pointer',
            isActive
              ? 'bg-white/[0.08] text-surface-50'
              : 'text-surface-300 hover:text-surface-100 hover:bg-white/[0.04]',
          )}
        >
          <Settings size={18} strokeWidth={1.8} />
          <span>Configuración</span>
        </NavLink>
        <p className="px-3 pt-2 text-[10px] text-surface-500">Platify v1.0</p>
      </div>
    </aside>
  )
}
