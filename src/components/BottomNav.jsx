import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Clock, PlusCircle, Wallet, Menu } from 'lucide-react'
import { cn } from '../lib/utils'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Inicio' },
  { to: '/history', icon: Clock, label: 'Historial' },
  { to: '/add/expense', icon: PlusCircle, label: 'Registrar', isCenter: true },
  { to: '/accounts', icon: Wallet, label: 'Cuentas' },
  { to: '/more', icon: Menu, label: 'Más' },
]

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface-900/95 backdrop-blur-xl border-t border-white/[0.06] safe-bottom z-50 lg:hidden">
      <div className="flex items-center justify-around max-w-lg mx-auto px-2 h-[60px]">
        {navItems.map(({ to, icon: Icon, label, isCenter }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => cn(
              'flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer',
              isCenter ? '' : (isActive ? 'text-brand-500' : 'text-surface-400 hover:text-surface-200')
            )}
          >
            {({ isActive }) =>
              isCenter ? (
                <div className="flex flex-col items-center -mt-3.5">
                  <div className="w-11 h-11 rounded-full bg-brand-500 flex items-center justify-center shadow-lg shadow-brand-500/25">
                    <Icon size={22} className="text-white" strokeWidth={2} />
                  </div>
                  <span className="text-surface-400 mt-0.5">{label}</span>
                </div>
              ) : (
                <>
                  <Icon size={20} strokeWidth={isActive ? 2.2 : 1.6} />
                  <span>{label}</span>
                </>
              )
            }
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
