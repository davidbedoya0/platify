import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Calculator, ArrowLeft, ChevronRight, Star, Copy } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import BudgetsOverview from '../components/BudgetsOverview'
import { useToast } from '../components/Toast'
import { getBudgets, createBudget, getBudgetItems, setBudgetPrincipal } from '../lib/supabase'
import { formatCurrency, formatMonth, currentMonthStart, cn } from '../lib/utils'

export default function Budgets() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [budgets, setBudgets] = useState([])
  const [budgetItems, setBudgetItems] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    setLoading(true)
    const { data } = await getBudgets()
    const bs = data || []
    setBudgets(bs)

    // Cargar items de cada presupuesto para calcular totales
    const allItems = {}
    await Promise.all(bs.map(async (b) => {
      const { data: items } = await getBudgetItems(b.id)
      allItems[b.id] = items || []
    }))
    setBudgetItems(allItems)
    setLoading(false)
  }

  // Agrupar presupuestos por mes
  const monthGroups = useMemo(() => {
    const groups = {}
    budgets.forEach(b => {
      if (!groups[b.month]) groups[b.month] = []
      groups[b.month].push(b)
    })
    // Ordenar meses descendente y dentro de cada mes: principal primero
    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, items]) => ({
        month,
        budgets: items.sort((a, b) => (b.is_principal ? 1 : 0) - (a.is_principal ? 1 : 0)),
      }))
  }, [budgets])

  async function handleCreateCurrent() {
    const month = currentMonthStart()
    const hasForMonth = budgets.some(b => b.month === month)
    await createBudget({
      month,
      name: hasForMonth ? 'Alternativo' : 'Principal',
      is_principal: !hasForMonth,
    })
    showToast('Presupuesto creado')
    loadData()
  }

  async function handleCreateForMonth(month) {
    await createBudget({
      month,
      name: 'Alternativo',
      is_principal: false,
    })
    showToast('Presupuesto alternativo creado')
    loadData()
  }

  async function handleSetPrincipal(budgetId, month) {
    await setBudgetPrincipal(budgetId, month)
    showToast('Presupuesto marcado como principal')
    loadData()
  }

  function getBudgetSummary(budgetId) {
    const items = budgetItems[budgetId] || []
    const income = items.filter(i => i.type === 'income').reduce((s, i) => s + Number(i.amount), 0)
    const expense = items.filter(i => i.type !== 'income').reduce((s, i) => s + Number(i.amount), 0)
    const count = items.length
    return { income, expense, balance: income - expense, count }
  }

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-surface-400 hover:text-surface-200 cursor-pointer lg:hidden"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold flex-1">Presupuestos</h1>
        <button onClick={handleCreateCurrent} className="p-2 bg-brand-500 rounded-lg text-surface-900 cursor-pointer"><Plus size={20} /></button>
      </div>

      {budgets.length > 0 ? (
        <>
          {/* Overview con analytics (solo principales) */}
          <BudgetsOverview budgets={budgets} budgetItems={budgetItems} />

          {/* Lista de presupuestos agrupados por mes */}
          <div className="space-y-6">
            {monthGroups.map(({ month, budgets: monthBudgets }) => (
              <div key={month}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider">{formatMonth(month)}</h2>
                  <button
                    onClick={() => handleCreateForMonth(month)}
                    className="text-[10px] text-surface-500 hover:text-brand-500 flex items-center gap-1 transition-colors cursor-pointer"
                    title="Crear presupuesto alternativo"
                  >
                    <Copy size={12} /> Alternativo
                  </button>
                </div>

                <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
                  {monthBudgets.map(b => {
                    const summary = getBudgetSummary(b.id)
                    const pct = summary.income > 0 ? Math.round((summary.expense / summary.income) * 100) : 0
                    return (
                      <div
                        key={b.id}
                        className="card p-4 text-left hover:bg-surface-800/30 transition-colors"
                      >
                        {/* Header con nombre + acciones */}
                        <div className="flex items-center gap-2 mb-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              if (!b.is_principal) handleSetPrincipal(b.id, b.month)
                            }}
                            className={cn(
                              'shrink-0 transition-colors cursor-pointer',
                              b.is_principal
                                ? 'text-brand-500'
                                : 'text-surface-600 hover:text-brand-400'
                            )}
                            title={b.is_principal ? 'Principal' : 'Marcar como principal'}
                          >
                            <Star size={16} fill={b.is_principal ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            onClick={() => navigate(`/app/budgets/${b.id}`)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-surface-100 truncate">{b.name}</p>
                              {b.is_principal && (
                                <span className="text-[9px] px-1.5 py-0.5 bg-brand-500/15 text-brand-500 rounded-full font-medium shrink-0">
                                  Principal
                                </span>
                              )}
                            </div>
                          </button>
                          <button
                            onClick={() => navigate(`/app/budgets/${b.id}`)}
                            className="shrink-0 text-surface-600 cursor-pointer"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>

                        {/* Resumen */}
                        <button
                          onClick={() => navigate(`/app/budgets/${b.id}`)}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="grid grid-cols-3 gap-2 text-center text-xs mb-3">
                            <div>
                              <p className="text-xs text-surface-400 font-medium">Ingresos</p>
                              <p className="mono text-income">{formatCurrency(summary.income)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-surface-400 font-medium">Gastos</p>
                              <p className="mono text-expense">{formatCurrency(summary.expense)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-surface-400 font-medium">Balance</p>
                              <p className={cn('mono', summary.balance >= 0 ? 'text-income' : 'text-expense')}>
                                {formatCurrency(summary.balance)}
                              </p>
                            </div>
                          </div>
                          {summary.income > 0 && (
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px]">
                                <span className="text-surface-500">{summary.count} líneas</span>
                                <span className={cn('mono', pct > 100 ? 'text-expense' : 'text-surface-400')}>{pct}% del ingreso</span>
                              </div>
                              <div className="h-1.5 bg-surface-800/50 rounded-full overflow-hidden">
                                <div
                                  className={cn('h-full rounded-full transition-all', pct >= 100 ? 'bg-expense' : pct >= 80 ? 'bg-warning' : 'bg-income')}
                                  style={{ width: `${Math.min(pct, 100)}%` }}
                                />
                              </div>
                            </div>
                          )}
                          {b.notes && <p className="text-[10px] text-surface-500 mt-2">{b.notes}</p>}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        !loading && (
          <EmptyState icon={Calculator} title="Sin presupuestos" description="Crea tu presupuesto mensual para planificar tus finanzas" actionLabel="Crear presupuesto" onAction={handleCreateCurrent} />
        )
      )}
    </div>
  )
}
