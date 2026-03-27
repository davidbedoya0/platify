import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import {
  LayoutDashboard, Clock, Wallet, Calculator, Settings,
  Search, Plus, Command, Menu, X, ChevronDown,
  DollarSign, Receipt, Landmark, Target, TrendingUp, Users
} from 'lucide-react'
import { cn } from '../lib/utils'

const primaryNav = [
  { to: '/app', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/app/accounts', icon: Wallet, label: 'Cuentas' },
  { to: '/app/history', icon: Clock, label: 'Historial' },
  { to: '/app/budgets', icon: Calculator, label: 'Presupuestos' },
]

const moreNav = [
  { to: '/app/incomes', icon: DollarSign, label: 'Ingresos' },
  { to: '/app/fixed-expenses', icon: Receipt, label: 'Gastos fijos' },
  { to: '/app/debts', icon: Landmark, label: 'Deudas' },
  { to: '/app/savings', icon: Target, label: 'Metas de ahorro' },
  { to: '/app/investments', icon: TrendingUp, label: 'Inversiones' },
  { to: '/app/personas', icon: Users, label: 'Personas' },
]

export default function TopNav({ onOpenCommand }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const isMoreActive = moreNav.some(n => location.pathname.startsWith(n.to))

  return (
    <>
      <header className="sticky top-0 z-40 bg-bg-base/80 backdrop-blur-xl border-b border-border-subtle">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center gap-4">
          {/* Logo */}
          <button onClick={() => navigate('/')} className="flex items-center gap-2.5 shrink-0 cursor-pointer mr-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
              <span className="text-white font-bold text-xs font-heading">P</span>
            </div>
            <span className="font-heading font-semibold text-sm text-text-primary tracking-tight hidden sm:block">Platify</span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {primaryNav.map(({ to, icon: Icon, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer',
                  isActive
                    ? 'bg-accent-muted text-accent-light'
                    : 'text-text-tertiary hover:text-text-primary hover:bg-bg-surface'
                )}
              >
                <Icon size={15} strokeWidth={1.8} />
                {label}
              </NavLink>
            ))}

            {/* More dropdown */}
            <div className="relative">
              <button
                onClick={() => setMoreOpen(!moreOpen)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer',
                  isMoreActive
                    ? 'bg-accent-muted text-accent-light'
                    : 'text-text-tertiary hover:text-text-primary hover:bg-bg-surface'
                )}
              >
                Más
                <ChevronDown size={13} className={cn('transition-transform', moreOpen && 'rotate-180')} />
              </button>

              {moreOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setMoreOpen(false)} />
                  <div className="absolute top-full left-0 mt-1 w-56 py-2 card-elevated z-40 animate-slide-down">
                    {moreNav.map(({ to, icon: Icon, label }) => (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() => setMoreOpen(false)}
                        className={({ isActive }) => cn(
                          'flex items-center gap-3 px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                          isActive
                            ? 'text-accent-light bg-accent-muted'
                            : 'text-text-secondary hover:text-text-primary hover:bg-bg-surface'
                        )}
                      >
                        <Icon size={15} strokeWidth={1.8} />
                        {label}
                      </NavLink>
                    ))}
                    <div className="my-1.5 mx-4 border-t border-border-subtle" />
                    <NavLink
                      to="/app/settings"
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) => cn(
                        'flex items-center gap-3 px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                        isActive
                          ? 'text-accent-light bg-accent-muted'
                          : 'text-text-secondary hover:text-text-primary hover:bg-bg-surface'
                      )}
                    >
                      <Settings size={15} strokeWidth={1.8} />
                      Configuración
                    </NavLink>
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Search / Command palette trigger */}
          <button
            onClick={onOpenCommand}
            className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-bg-raised border border-border-subtle text-text-muted text-sm hover:border-border-default transition-colors cursor-pointer w-56"
          >
            <Search size={14} />
            <span className="flex-1 text-left text-xs">Buscar...</span>
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-bg-surface text-[10px] font-mono text-text-muted border border-border-subtle">⌘</kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-bg-surface text-[10px] font-mono text-text-muted border border-border-subtle">K</kbd>
            </div>
          </button>

          {/* Quick add */}
          <button
            onClick={() => navigate('/app/add/expense')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-accent-DEFAULT hover:bg-accent-dark text-white text-[13px] font-semibold font-heading rounded-lg transition-colors cursor-pointer"
          >
            <Plus size={15} strokeWidth={2.5} />
            <span className="hidden sm:inline">Registrar</span>
          </button>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 text-text-tertiary hover:text-text-primary cursor-pointer"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile nav drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-border-subtle bg-bg-base/95 backdrop-blur-xl animate-slide-down">
            <nav className="p-4 space-y-1 max-h-[70vh] overflow-y-auto">
              {[...primaryNav, ...moreNav].map(({ to, icon: Icon, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                    isActive
                      ? 'bg-accent-muted text-accent-light'
                      : 'text-text-secondary hover:text-text-primary hover:bg-bg-surface'
                  )}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  {label}
                </NavLink>
              ))}
              <div className="my-2 border-t border-border-subtle" />
              <NavLink
                to="/app/settings"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                  isActive
                    ? 'bg-accent-muted text-accent-light'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-surface'
                )}
              >
                <Settings size={18} strokeWidth={1.8} />
                Configuración
              </NavLink>
            </nav>
          </div>
        )}
      </header>

      {/* Mobile bottom bar (simplified) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-bg-base/95 backdrop-blur-xl border-t border-border-subtle safe-bottom z-50 lg:hidden">
        <div className="flex items-center justify-around max-w-lg mx-auto px-2 h-14">
          {primaryNav.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn(
                'flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer py-1',
                isActive ? 'text-accent-light' : 'text-text-muted'
              )}
            >
              <Icon size={20} strokeWidth={1.6} />
              <span>{label}</span>
            </NavLink>
          ))}
          <button
            onClick={() => navigate('/app/add/expense')}
            className="flex flex-col items-center gap-0.5 text-[10px] font-medium cursor-pointer py-1"
          >
            <div className="w-9 h-9 rounded-full bg-accent-DEFAULT flex items-center justify-center -mt-1">
              <Plus size={18} className="text-white" strokeWidth={2.5} />
            </div>
          </button>
        </div>
      </nav>
    </>
  )
}
