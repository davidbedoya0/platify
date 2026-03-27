import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, LayoutDashboard, Clock, Wallet, Calculator, Settings,
  DollarSign, Receipt, Landmark, Target, TrendingUp, Users,
  Plus, ArrowRight
} from 'lucide-react'
import { cn } from '../lib/utils'

const actions = [
  { id: 'add-expense', label: 'Registrar gasto', icon: Plus, to: '/app/add/expense', group: 'Acciones' },
  { id: 'add-income', label: 'Registrar ingreso', icon: Plus, to: '/app/add/income', group: 'Acciones' },
  { id: 'add-transfer', label: 'Registrar transferencia', icon: Plus, to: '/app/add/transfer', group: 'Acciones' },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/app', group: 'Navegación' },
  { id: 'accounts', label: 'Cuentas', icon: Wallet, to: '/app/accounts', group: 'Navegación' },
  { id: 'history', label: 'Historial', icon: Clock, to: '/app/history', group: 'Navegación' },
  { id: 'budgets', label: 'Presupuestos', icon: Calculator, to: '/app/budgets', group: 'Navegación' },
  { id: 'incomes', label: 'Ingresos', icon: DollarSign, to: '/app/incomes', group: 'Navegación' },
  { id: 'fixed-expenses', label: 'Gastos fijos', icon: Receipt, to: '/app/fixed-expenses', group: 'Navegación' },
  { id: 'debts', label: 'Deudas', icon: Landmark, to: '/app/debts', group: 'Navegación' },
  { id: 'savings', label: 'Metas de ahorro', icon: Target, to: '/app/savings', group: 'Navegación' },
  { id: 'investments', label: 'Inversiones', icon: TrendingUp, to: '/app/investments', group: 'Navegación' },
  { id: 'personas', label: 'Personas', icon: Users, to: '/app/personas', group: 'Navegación' },
  { id: 'settings', label: 'Configuración', icon: Settings, to: '/app/settings', group: 'Navegación' },
]

export default function CommandPalette({ isOpen, onClose }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  const filtered = query.trim()
    ? actions.filter(a =>
        a.label.toLowerCase().includes(query.toLowerCase())
      )
    : actions

  const groups = filtered.reduce((acc, action) => {
    if (!acc[action.group]) acc[action.group] = []
    acc[action.group].push(action)
    return acc
  }, {})

  const flatFiltered = Object.values(groups).flat()

  const handleSelect = useCallback((action) => {
    navigate(action.to)
    onClose()
    setQuery('')
    setSelectedIndex(0)
  }, [navigate, onClose])

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    if (!isOpen) return

    function handleKey(e) {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex(i => Math.min(i + 1, flatFiltered.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex(i => Math.max(i - 1, 0))
      }
      if (e.key === 'Enter' && flatFiltered[selectedIndex]) {
        e.preventDefault()
        handleSelect(flatFiltered[selectedIndex])
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, selectedIndex, flatFiltered, handleSelect, onClose])

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current) return
    const el = listRef.current.querySelector(`[data-index="${selectedIndex}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex])

  if (!isOpen) return null

  let flatIndex = -1

  return (
    <div className="fixed inset-0 z-[200]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      {/* Palette */}
      <div className="relative max-w-lg w-full mx-auto mt-[15vh] animate-slide-down">
        <div className="card-elevated overflow-hidden mx-4">
          {/* Search input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle">
            <Search size={18} className="text-text-muted shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Buscar acciones, páginas..."
              className="flex-1 bg-transparent text-text-primary text-sm outline-none placeholder:text-text-muted"
            />
            <kbd className="px-1.5 py-0.5 rounded bg-bg-surface text-[10px] font-mono text-text-muted border border-border-subtle shrink-0">ESC</kbd>
          </div>

          {/* Results */}
          <div ref={listRef} className="max-h-[50vh] overflow-y-auto py-2">
            {flatFiltered.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-text-muted">
                No se encontraron resultados
              </div>
            ) : (
              Object.entries(groups).map(([group, items]) => (
                <div key={group}>
                  <p className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-[0.1em] text-text-muted font-semibold">
                    {group}
                  </p>
                  {items.map((action) => {
                    flatIndex++
                    const idx = flatIndex
                    const Icon = action.icon
                    return (
                      <button
                        key={action.id}
                        data-index={idx}
                        onClick={() => handleSelect(action)}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer',
                          idx === selectedIndex
                            ? 'bg-accent-muted text-accent-light'
                            : 'text-text-secondary hover:bg-bg-surface'
                        )}
                      >
                        <Icon size={16} strokeWidth={1.8} />
                        <span className="text-sm font-medium flex-1">{action.label}</span>
                        {idx === selectedIndex && (
                          <ArrowRight size={14} className="text-accent-DEFAULT" />
                        )}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-border-subtle flex items-center gap-4 text-[10px] text-text-muted">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-bg-surface font-mono border border-border-subtle">↑↓</kbd>
              navegar
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-bg-surface font-mono border border-border-subtle">↵</kbd>
              seleccionar
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-bg-surface font-mono border border-border-subtle">esc</kbd>
              cerrar
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
