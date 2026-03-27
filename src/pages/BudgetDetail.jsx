import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Pencil, Landmark, Receipt, Target, DollarSign, Sparkles, ShoppingBag, ChevronDown, ChevronUp, AlertTriangle, TrendingUp, TrendingDown, CheckCircle } from 'lucide-react'
import Modal from '../components/Modal'
import BudgetCompare from '../components/BudgetCompare'
import BudgetItemForm from '../components/BudgetItemForm'
import ProgressBar from '../components/ProgressBar'
import { useToast } from '../components/Toast'
import { getBudget, getBudgetItems, createBudgetItem, updateBudgetItem, deleteBudgetItem, getTransactions } from '../lib/supabase'
import { formatCurrency, formatMonth, getMonthRange, BUDGET_ITEM_TYPES, FREQUENCIES, cn } from '../lib/utils'

export default function BudgetDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [budget, setBudget] = useState(null)
  const [items, setItems] = useState([])
  const [execution, setExecution] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [saving, setSaving] = useState(false)
  const [collapsedTypes, setCollapsedTypes] = useState({})
  const [showUnbudgeted, setShowUnbudgeted] = useState(false)

  useEffect(() => { loadData() }, [id])

  async function loadData() {
    const { data: b } = await getBudget(id)
    if (!b) { navigate('/app/budgets'); return }
    setBudget(b)

    const { data: bi } = await getBudgetItems(b.id)
    setItems(bi || [])

    // Cargar ejecución real del mes
    const { start, end } = getMonthRange(b.month)
    const { data: txs } = await getTransactions({ date_from: start, date_to: end, limit: 500 })
    setExecution(txs || [])
  }

  // ── Lógica mejorada de comparación ──
  // Prioridad: 1) budget_item_id directo, 2) category_id fallback (sin doble conteo)
  const { compareData, incomeCompareData, unbudgetedExpenses, matchedTxIds } = useMemo(() => {
    const incomeItems = items.filter(i => i.type === 'income')
    const expenseItems = items.filter(i => i.type !== 'income')
    const matchedTxIds = new Set()

    function computeExecuted(item, txType) {
      const txs = execution.filter(t => t.type === txType)
      let total = 0

      // 1) Transacciones directamente asociadas por budget_item_id
      txs.filter(t => t.budget_item_id === item.id).forEach(t => {
        total += Number(t.amount)
        matchedTxIds.add(t.id)
      })

      // 2) Fallback por category_id (solo txs no ya asignadas directamente a otro item)
      if (item.category_id) {
        txs.filter(t =>
          !t.budget_item_id &&
          !matchedTxIds.has(t.id) &&
          t.category_id === item.category_id
        ).forEach(t => {
          total += Number(t.amount)
          matchedTxIds.add(t.id)
        })
      }

      return total
    }

    const compareData = expenseItems.map(item => ({
      label: item.label,
      type: item.type,
      budgeted: Number(item.amount),
      executed: computeExecuted(item, 'expense'),
      categoryIcon: item.category?.icon || null,
    }))

    const incomeCompareData = incomeItems.map(item => ({
      label: item.label,
      type: item.type,
      budgeted: Number(item.amount),
      executed: computeExecuted(item, 'income'),
      categoryIcon: item.category?.icon || null,
    }))

    // Gastos no presupuestados
    const unbudgetedExpenses = execution.filter(t =>
      t.type === 'expense' && !matchedTxIds.has(t.id)
    )

    return { compareData, incomeCompareData, unbudgetedExpenses, matchedTxIds }
  }, [items, execution])

  // Calcular resumen
  const incomeItems = items.filter(i => i.type === 'income')
  const expenseItems = items.filter(i => i.type !== 'income')
  const totalBudgetedIncome = incomeItems.reduce((s, i) => s + Number(i.amount), 0)
  const totalBudgetedExpense = expenseItems.reduce((s, i) => s + Number(i.amount), 0)

  const totalExecutedIncome = execution.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const totalExecutedExpense = execution.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

  const balance = totalBudgetedIncome - totalBudgetedExpense
  const realBalance = totalExecutedIncome - totalExecutedExpense
  const totalUnbudgeted = unbudgetedExpenses.reduce((s, t) => s + Number(t.amount), 0)

  // ── Salud del presupuesto ──
  const overBudgetItems = compareData.filter(i => i.executed > i.budgeted)
  const underBudgetItems = compareData.filter(i => i.budgeted > 0 && i.executed < i.budgeted)
  const remainingBudget = totalBudgetedExpense - compareData.reduce((s, i) => s + i.executed, 0)

  // Proyección basada en días del mes
  const dayOfMonth = budget ? new Date().getDate() : 1
  const daysInMonth = budget ? new Date(new Date(budget.month + 'T00:00:00').getFullYear(), new Date(budget.month + 'T00:00:00').getMonth() + 1, 0).getDate() : 30
  const isCurrentMonth = budget ? getMonthRange(budget.month).start === getMonthRange(new Date().toISOString().split('T')[0]).start : false
  const projectedExpense = isCurrentMonth && dayOfMonth > 0
    ? Math.round((totalExecutedExpense / dayOfMonth) * daysInMonth)
    : totalExecutedExpense

  async function handleAddItem(formData) {
    setSaving(true)
    await createBudgetItem({ budget_id: budget.id, ...formData })
    showToast('Linea agregada')
    setSaving(false)
    setShowModal(false)
    setEditItem(null)
    loadData()
  }

  async function handleEditItem(formData) {
    setSaving(true)
    await updateBudgetItem(editItem.id, formData)
    showToast('Linea actualizada')
    setSaving(false)
    setShowModal(false)
    setEditItem(null)
    loadData()
  }

  async function handleDeleteItem(id) {
    await deleteBudgetItem(id)
    showToast('Linea eliminada')
    loadData()
  }

  function openEdit(item) {
    setEditItem(item)
    setShowModal(true)
  }

  function openCreate() {
    setEditItem(null)
    setShowModal(true)
  }

  function toggleType(type) {
    setCollapsedTypes(prev => ({ ...prev, [type]: !prev[type] }))
  }

  // Agrupar items por tipo con subtotales
  const typeOrder = ['income', 'fixed_expense', 'debt_payment', 'savings', 'leisure', 'other']
  const typeIcons = {
    income: DollarSign,
    fixed_expense: Receipt,
    debt_payment: Landmark,
    savings: Target,
    leisure: ShoppingBag,
    other: Sparkles,
  }
  const typeColors = {
    income: 'text-income',
    fixed_expense: 'text-expense',
    debt_payment: 'text-warning',
    savings: 'text-brand-500',
    leisure: 'text-info',
    other: 'text-surface-400',
  }

  function renderItemDetail(item) {
    const extras = []
    if (item.debt && item.type === 'debt_payment') {
      extras.push(`Saldo: ${formatCurrency(item.debt.current_balance)}`)
      if (item.debt_plan) extras.push(`Plan: ${item.debt_plan.name}`)
    }
    if (item.fixed_expense && item.type === 'fixed_expense') {
      extras.push(FREQUENCIES[item.fixed_expense.frequency] || '')
    }
    if (item.savings_goal && item.type === 'savings') {
      const pct = item.savings_goal.target_amount > 0
        ? Math.round((item.savings_goal.current_amount / item.savings_goal.target_amount) * 100)
        : 0
      extras.push(`${pct}% de ${formatCurrency(item.savings_goal.target_amount)}`)
    }
    if (item.income && item.type === 'income') {
      extras.push(item.income.certainty === 'confirmed' ? 'Confirmado' : 'Planeado')
    }
    const hasLink = item.fixed_expense_id || item.debt_id || item.savings_goal_id || item.income_id
    if (!hasLink && ['fixed_expense', 'debt_payment', 'savings', 'income'].includes(item.type)) {
      extras.push('Sin vincular')
    }
    return extras.filter(Boolean).join(' · ')
  }

  // Encontrar ejecución por item para mostrar en la lista
  function getItemExecution(item) {
    const data = item.type === 'income' ? incomeCompareData : compareData
    const match = data.find(d => d.label === item.label && d.budgeted === Number(item.amount))
    return match ? match.executed : 0
  }

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-4">
      <button onClick={() => navigate('/app/budgets')} className="flex items-center gap-2 text-surface-400 hover:text-surface-200 cursor-pointer">
        <ArrowLeft size={18} /> Presupuestos
      </button>

      {/* Header del presupuesto */}
      <div className="text-center">
        <h1 className="text-lg font-bold">{budget?.name || 'Presupuesto'}</h1>
        <p className="text-sm text-surface-500">{budget ? formatMonth(budget.month) : ''}</p>
        {budget?.is_principal && (
          <span className="inline-block mt-1 text-[10px] px-2 py-0.5 bg-brand-500/15 text-brand-500 rounded-full font-medium">
            Principal
          </span>
        )}
      </div>

      {/* Desktop: 2 columnas para resumen */}
      <div className="lg:grid lg:grid-cols-2 lg:gap-4 space-y-4 lg:space-y-0">
        {/* Resumen */}
        <div className="card p-4 space-y-3">
          <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-2">Resumen del mes</h2>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-xs text-surface-400 font-medium">Ingresos esperados</p>
              <p className="mono text-sm text-income">{formatCurrency(totalBudgetedIncome)}</p>
              <p className="text-[10px] text-surface-500">Ejecutado: {formatCurrency(totalExecutedIncome)}</p>
            </div>
            <div>
              <p className="text-xs text-surface-400 font-medium">Gastos presupuestados</p>
              <p className="mono text-sm text-expense">{formatCurrency(totalBudgetedExpense)}</p>
              <p className="text-[10px] text-surface-500">Ejecutado: {formatCurrency(totalExecutedExpense)}</p>
            </div>
          </div>

          {/* Balance real vs proyectado */}
          <div className="grid grid-cols-2 gap-4 text-center border-t border-white/[0.06] pt-3">
            <div>
              <p className="text-xs text-surface-400 font-medium">Balance proyectado</p>
              <p className={cn('mono text-lg', balance >= 0 ? 'text-income' : 'text-expense')}>
                {formatCurrency(balance)}
              </p>
            </div>
            <div>
              <p className="text-xs text-surface-400 font-medium">Balance real</p>
              <p className={cn('mono text-lg', realBalance >= 0 ? 'text-income' : 'text-expense')}>
                {formatCurrency(realBalance)}
              </p>
            </div>
          </div>

          {/* Diferencia */}
          {totalBudgetedExpense > 0 && (
            <>
              <div className="text-center">
                <p className="text-xs text-surface-400 font-medium">
                  {totalExecutedExpense > totalBudgetedExpense ? 'Excedido en' : 'Disponible'}
                </p>
                <p className={cn('mono text-sm font-semibold', totalExecutedExpense > totalBudgetedExpense ? 'text-expense' : 'text-income')}>
                  {formatCurrency(Math.abs(totalBudgetedExpense - totalExecutedExpense))}
                </p>
              </div>
              <ProgressBar current={totalExecutedExpense} target={totalBudgetedExpense} budgetMode size="md" />
            </>
          )}

          {/* Proyección mes actual */}
          {isCurrentMonth && totalBudgetedExpense > 0 && (
            <div className="border-t border-white/[0.06] pt-3 text-center">
              <p className="text-xs text-surface-400 font-medium">Proyeccion a fin de mes</p>
              <p className={cn('mono text-sm', projectedExpense > totalBudgetedExpense ? 'text-expense' : 'text-income')}>
                {formatCurrency(projectedExpense)}
              </p>
              {projectedExpense > totalBudgetedExpense && (
                <p className="text-[10px] text-expense mt-0.5">
                  A este ritmo te pasaras por {formatCurrency(projectedExpense - totalBudgetedExpense)}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Comparación presupuesto vs ejecución */}
        <div className="card p-4">
          <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-3">Presupuesto vs Ejecucion</h2>
          {compareData.length > 0 ? (
            <BudgetCompare items={compareData} />
          ) : (
            <p className="text-sm text-surface-500 text-center py-4">Agrega lineas para ver la comparacion</p>
          )}
          {incomeCompareData.length > 0 && (
            <div className="mt-4 pt-3 border-t border-white/[0.06]">
              <p className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-2">Ingresos</p>
              <BudgetCompare items={incomeCompareData} isIncome />
            </div>
          )}
        </div>
      </div>

      {/* ── Salud del presupuesto ── */}
      {(overBudgetItems.length > 0 || underBudgetItems.length > 0 || unbudgetedExpenses.length > 0) && (
        <div className="card p-4 space-y-3">
          <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-2">Salud del presupuesto</h2>

          {/* Items sobregirados */}
          {overBudgetItems.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <TrendingUp size={14} className="text-expense" />
                <p className="text-xs font-semibold text-expense">Sobregirados ({overBudgetItems.length})</p>
              </div>
              <div className="space-y-1.5">
                {overBudgetItems.map((item, i) => {
                  const excess = item.executed - item.budgeted
                  const pct = Math.round((item.executed / item.budgeted) * 100)
                  return (
                    <div key={i} className="flex items-center justify-between py-1.5 px-3 bg-expense/5 rounded-lg border border-expense/10">
                      <span className="text-sm text-surface-200">{item.categoryIcon && `${item.categoryIcon} `}{item.label}</span>
                      <div className="text-right">
                        <span className="mono text-xs text-expense">+{formatCurrency(excess)}</span>
                        <span className="text-[10px] text-surface-500 ml-2">({pct}%)</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Items con presupuesto disponible */}
          {underBudgetItems.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <CheckCircle size={14} className="text-income" />
                <p className="text-xs font-semibold text-income">Con saldo disponible ({underBudgetItems.length})</p>
              </div>
              <div className="space-y-1.5">
                {underBudgetItems.map((item, i) => {
                  const remaining = item.budgeted - item.executed
                  const pct = Math.round((item.executed / item.budgeted) * 100)
                  return (
                    <div key={i} className="flex items-center justify-between py-1.5 px-3 bg-income/5 rounded-lg border border-income/10">
                      <span className="text-sm text-surface-200">{item.categoryIcon && `${item.categoryIcon} `}{item.label}</span>
                      <div className="text-right">
                        <span className="mono text-xs text-income">{formatCurrency(remaining)}</span>
                        <span className="text-[10px] text-surface-500 ml-2">({pct}% usado)</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Resumen rápido */}
          {remainingBudget !== 0 && (
            <div className="border-t border-white/[0.06] pt-3 text-center">
              <p className="text-xs text-surface-400 font-medium">
                {remainingBudget > 0 ? 'Total disponible en presupuesto' : 'Total excedido del presupuesto'}
              </p>
              <p className={cn('mono text-sm font-semibold', remainingBudget > 0 ? 'text-income' : 'text-expense')}>
                {formatCurrency(Math.abs(remainingBudget))}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Gastos fuera del presupuesto ── */}
      {unbudgetedExpenses.length > 0 && (
        <div className="card p-4">
          <button
            onClick={() => setShowUnbudgeted(prev => !prev)}
            className="w-full flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-warning" />
              <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider">Gastos fuera del presupuesto</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="mono text-sm text-warning font-semibold">{formatCurrency(totalUnbudgeted)}</span>
              <span className="text-[10px] px-1.5 py-0.5 bg-warning/15 text-warning rounded-full">{unbudgetedExpenses.length}</span>
              {showUnbudgeted
                ? <ChevronUp size={14} className="text-surface-600" />
                : <ChevronDown size={14} className="text-surface-600" />
              }
            </div>
          </button>

          {showUnbudgeted && (
            <div className="mt-3 space-y-1">
              {unbudgetedExpenses.map(tx => (
                <div key={tx.id} className="flex items-center justify-between py-1.5 px-3 bg-warning/5 rounded-lg border border-warning/10">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{tx.category?.icon || '📦'}</span>
                      <p className="text-sm text-surface-200 truncate">{tx.description || tx.category?.name || 'Sin descripcion'}</p>
                    </div>
                    <p className="text-[10px] text-surface-500">{tx.category?.name || 'Sin categoria'}</p>
                  </div>
                  <span className="mono text-sm text-warning shrink-0">{formatCurrency(tx.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Líneas del presupuesto agrupadas por tipo con subtotales */}
      <div className="card p-4 space-y-1">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider">Lineas del presupuesto</h2>
          <button onClick={openCreate} className="text-xs text-brand-500 flex items-center gap-1 cursor-pointer">
            <Plus size={14} /> Agregar
          </button>
        </div>

        {items.length === 0 && (
          <p className="text-sm text-surface-500 text-center py-4">No hay lineas. Agrega ingresos, gastos y metas.</p>
        )}

        {typeOrder.map(type => {
          const typeItems = items.filter(i => i.type === type)
          if (typeItems.length === 0) return null

          const Icon = typeIcons[type]
          const color = typeColors[type]
          const subtotal = typeItems.reduce((s, i) => s + Number(i.amount), 0)
          const isCollapsed = collapsedTypes[type]

          return (
            <div key={type} className="border-b border-white/[0.06] last:border-0 pb-2 last:pb-0">
              {/* Cabecera de tipo con subtotal (clickeable para colapsar) */}
              <button
                onClick={() => toggleType(type)}
                className="w-full flex items-center gap-2 py-2 px-1 hover:bg-surface-800/30 rounded-lg transition-colors cursor-pointer"
              >
                <Icon size={15} className={color} />
                <span className="text-xs font-medium text-surface-400 uppercase tracking-wider flex-1 text-left">
                  {BUDGET_ITEM_TYPES[type]}
                </span>
                <span className={cn('mono text-sm font-semibold', color)}>
                  {formatCurrency(subtotal)}
                </span>
                {isCollapsed
                  ? <ChevronDown size={14} className="text-surface-600" />
                  : <ChevronUp size={14} className="text-surface-600" />
                }
              </button>

              {/* Items dentro del tipo */}
              {!isCollapsed && (
                <div className="ml-5 space-y-0.5">
                  {typeItems.map(item => {
                    const detail = renderItemDetail(item)
                    const executed = getItemExecution(item)
                    const budgeted = Number(item.amount)
                    const pct = budgeted > 0 ? Math.round((executed / budgeted) * 100) : 0
                    const isOver = executed > budgeted
                    return (
                      <div key={item.id} className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-surface-800/30 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {item.category?.icon && <span className="text-sm">{item.category.icon}</span>}
                            <p className="text-sm text-surface-200 truncate">{item.label}</p>
                          </div>
                          {/* Mini barra de ejecución */}
                          {budgeted > 0 && executed > 0 && (
                            <div className="flex items-center gap-2 mt-0.5">
                              <div className="h-1 flex-1 bg-surface-800/50 rounded-full overflow-hidden max-w-[120px]">
                                <div
                                  className={cn('h-full rounded-full', isOver ? 'bg-expense' : pct >= 80 ? 'bg-warning' : 'bg-income')}
                                  style={{ width: `${Math.min(pct, 100)}%` }}
                                />
                              </div>
                              <span className={cn('text-[10px] mono', isOver ? 'text-expense' : 'text-surface-500')}>
                                {formatCurrency(executed)}/{formatCurrency(budgeted)}
                              </span>
                            </div>
                          )}
                          {detail && (
                            <p className={cn('text-[10px] mt-0.5', detail.includes('Sin vincular') ? 'text-warning' : 'text-surface-500')}>
                              {detail}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={cn('mono text-sm', type === 'income' ? 'text-income' : 'text-surface-300')}>
                            {formatCurrency(item.amount)}
                          </span>
                          <button
                            onClick={() => openEdit(item)}
                            className="text-surface-600 hover:text-brand-500 transition-colors p-1 cursor-pointer"
                            title="Editar"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="text-surface-600 hover:text-expense transition-colors p-1 cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditItem(null) }}
        title={editItem ? 'Editar linea' : 'Agregar linea'}
      >
        <BudgetItemForm
          key={editItem?.id || 'new'}
          onSubmit={editItem ? handleEditItem : handleAddItem}
          saving={saving}
          editItem={editItem}
        />
      </Modal>
    </div>
  )
}
