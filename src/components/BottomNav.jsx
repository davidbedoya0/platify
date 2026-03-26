import { NavLink } from 'react-router-dom'
import { Home, Clock, PlusCircle, Wallet, Menu } from 'lucide-react'
import { cn } from '../lib/utils'

const navItems = [
  { to: '/', icon: Home, label: 'Inicio' },
  { to: '/history', icon: Clock, label: 'Historial' },
  { to: '/add/expense', icon: PlusCircle, label: 'Registrar', isCenter: true },
  { to: '/accounts', icon: Wallet, label: 'Cuentas' },
  { to: '/more', icon: Menu, label: 'Más' },
]

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-dark-900/95 backdrop-blur-lg border-t border-dark-700/50 safe-bottom z-50 lg:hidden">
      <div className="flex items-center justify-around max-w-lg mx-auto px-2 h-16">
        {navItems.map(({ to, icon: Icon, label, isCenter }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => cn(
              'flex flex-col items-center gap-0.5 text-[10px] transition-colors',
              isCenter ? '' : (isActive ? 'text-plat-500' : 'text-dark-500 hover:text-dark-300')
            )}
          >
            {({ isActive }) =>
              isCenter ? (
                <div className="flex flex-col items-center -mt-4">
                  <div className="w-12 h-12 rounded-full bg-plat-500 flex items-center justify-center shadow-lg shadow-plat-500/30">
                    <Icon size={24} className="text-dark-900" />
                  </div>
                  <span className="text-dark-400 mt-0.5">{label}</span>
                </div>
              ) : (
                <>
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 1.5} />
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
