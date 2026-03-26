import { useState, useEffect } from 'react'
import { getDebts, getDebtPlans, getFixedExpenses, getSavingsGoals, getIncomes, getCategoriesByType } from '../lib/supabase'
import { formatCurrency, BUDGET_ITEM_TYPES, FREQUENCIES, DEBT_STRATEGIES } from '../lib/utils'

/**
 * Formulario inteligente para agregar/editar líneas al presupuesto.
 * Según el tipo seleccionado, muestra selectores vinculados a deudas, gastos fijos, etc.
 *
 * Props:
 *  - onSubmit(formData): callback al guardar
 *  - saving: boolean, deshabilita botón
 *  - editItem: objeto item para modo edición (null = modo creación)
 */
export default function BudgetItemForm({ onSubmit, saving, editItem = null }) {
  const [form, setForm] = useState({
    type: editItem?.type || 'fixed_expense',
    label: editItem?.label || '',
    amount: editItem ? String(editItem.amount) : '',
    fixed_expense_id: editItem?.fixed_expense_id || null,
    debt_id: editItem?.debt_id || null,
    debt_plan_id: editItem?.debt_plan_id || null,
    savings_goal_id: editItem?.savings_goal_id || null,
    income_id: editItem?.income_id || null,
    category_id: editItem?.category_id || null,
  })

  // Datos para los selectores
  const [debts, setDebts] = useState([])
  const [debtPlans, setDebtPlans] = useState([])
  const [fixedExpenses, setFixedExpenses] = useState([])
  const [savingsGoals, setSavingsGoals] = useState([])
  const [incomes, setIncomes] = useState([])
  const [expenseCategories, setExpenseCategories] = useState([])
  const [incomeCategories, setIncomeCategories] = useState([])
  const [useManualAmount, setUseManualAmount] = useState(
    editItem?.type === 'debt_payment' && editItem?.debt_plan_id ? false : true
  )

  useEffect(() => {
    loadAllData()
  }, [])

  async function loadAllData() {
    const [dRes, feRes, sgRes, iRes, ecRes, icRes] = await Promise.all([
      getDebts(), getFixedExpenses(), getSavingsGoals(), getIncomes(),
      getCategoriesByType('expense'), getCategoriesByType('income')
    ])
    setDebts((dRes.data || []).filter(d => d.is_active && d.direction === 'owed'))
    // Filtrar gastos fijos vigentes
    const today = new Date().toISOString().split('T')[0]
    setFixedExpenses((feRes.data || []).filter(e =>
      e.is_active && e.start_date <= today && (!e.end_date || e.end_date >= today)
    ))
    setSavingsGoals((sgRes.data || []).filter(g => !g.is_completed))
    setIncomes(iRes.data || [])
    setExpenseCategories(ecRes.data || [])
    setIncomeCategories(icRes.data || [])

    // Si estamos editando un pago de deuda, cargar sus planes
    if (editItem?.debt_id) {
      const { data: plans } = await getDebtPlans(editItem.debt_id)
      setDebtPlans(plans || [])
    }
  }

  // Cuando cambia el tipo, resetear campos vinculados
  function handleTypeChange(type) {
    setForm({
      type,
      label: '',
      amount: '',
      fixed_expense_id: null,
      debt_id: null,
      debt_plan_id: null,
      savings_goal_id: null,
      income_id: null,
      category_id: null,
    })
    setDebtPlans([])
    setUseManualAmount(true)
  }

  // Seleccionar un gasto fijo
  function handleSelectFixedExpense(id) {
    const exp = fixedExpenses.find(e => e.id === id)
    if (exp) {
      setForm(f => ({
        ...f,
        fixed_expense_id: id,
        label: exp.name,
        amount: String(exp.amount),
        category_id: exp.category_id || null,
      }))
    }
  }

  // Seleccionar una deuda
  async function handleSelectDebt(id) {
    const debt = debts.find(d => d.id === id)
    if (debt) {
      setForm(f => ({
        ...f,
        debt_id: id,
        label: debt.name,
        amount: String(debt.min_payment || ''),
        debt_plan_id: null,
      }))
      // Cargar planes de esta deuda
      const { data: plans } = await getDebtPlans(id)
      setDebtPlans(plans || [])
      setUseManualAmount(true)
    }
  }

  // Seleccionar un plan de pago
  function handleSelectPlan(planId) {
    if (!planId) {
      setUseManualAmount(true)
      setForm(f => ({ ...f, debt_plan_id: null, amount: '' }))
      return
    }
    const plan = debtPlans.find(p => p.id === planId)
    if (plan) {
      setUseManualAmount(false)
      setForm(f => ({
        ...f,
        debt_plan_id: planId,
        amount: String(plan.monthly_payment || ''),
      }))
    }
  }

  // Seleccionar una meta de ahorro
  function handleSelectSavingsGoal(id) {
    const goal = savingsGoals.find(g => g.id === id)
    if (goal) {
      setForm(f => ({
        ...f,
        savings_goal_id: id,
        label: goal.name,
      }))
    }
  }

  // Seleccionar un ingreso
  function handleSelectIncome(id) {
    const inc = incomes.find(i => i.id === id)
    if (inc) {
      setForm(f => ({
        ...f,
        income_id: id,
        label: inc.name,
        amount: String(inc.amount),
      }))
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.label.trim() || !form.amount) return
    onSubmit({
      type: form.type,
      label: form.label.trim(),
      amount: Number(form.amount),
      fixed_expense_id: form.fixed_expense_id || null,
      debt_id: form.debt_id || null,
      debt_plan_id: form.debt_plan_id || null,
      savings_goal_id: form.savings_goal_id || null,
      income_id: form.income_id || null,
      category_id: form.category_id || null,
    })
  }

  const inputClass = 'w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500'
  const selectClass = inputClass + ' appearance-none'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Tipo */}
      <div>
        <label className="block text-sm text-dark-400 mb-1.5">Tipo</label>
        <select value={form.type} onChange={e => handleTypeChange(e.target.value)} className={selectClass}>
          {Object.entries(BUDGET_ITEM_TYPES).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {/* ── GASTO FIJO: Selector de gastos fijos existentes ── */}
      {form.type === 'fixed_expense' && fixedExpenses.length > 0 && (
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Seleccionar gasto fijo</label>
          <select
            value={form.fixed_expense_id || ''}
            onChange={e => e.target.value ? handleSelectFixedExpense(e.target.value) : handleTypeChange('fixed_expense')}
            className={selectClass}
          >
            <option value="">Personalizado...</option>
            {fixedExpenses.map(exp => (
              <option key={exp.id} value={exp.id}>
                {exp.category?.icon || '📦'} {exp.name} — {formatCurrency(exp.amount)} ({FREQUENCIES[exp.frequency]})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ── PAGO DE DEUDA: Selector de deudas + planes ── */}
      {form.type === 'debt_payment' && (
        <>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Seleccionar deuda</label>
            {debts.length > 0 ? (
              <select
                value={form.debt_id || ''}
                onChange={e => e.target.value ? handleSelectDebt(e.target.value) : handleTypeChange('debt_payment')}
                className={selectClass}
              >
                <option value="">Seleccionar...</option>
                {debts.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.name} — Saldo: {formatCurrency(d.current_balance)}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-dark-500 py-2">No hay deudas activas registradas</p>
            )}
          </div>

          {/* Planes de pago */}
          {form.debt_id && debtPlans.length > 0 && (
            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Plan de pago</label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 p-3 rounded-xl border border-dark-700/50 bg-dark-800/50 cursor-pointer hover:border-dark-600 transition-colors">
                  <input
                    type="radio"
                    name="plan"
                    checked={useManualAmount}
                    onChange={() => handleSelectPlan(null)}
                    className="accent-plat-500"
                  />
                  <span className="text-sm text-dark-300">Monto manual</span>
                </label>
                {debtPlans.map(plan => (
                  <label
                    key={plan.id}
                    className="flex items-center gap-2 p-3 rounded-xl border border-dark-700/50 bg-dark-800/50 cursor-pointer hover:border-dark-600 transition-colors"
                  >
                    <input
                      type="radio"
                      name="plan"
                      checked={form.debt_plan_id === plan.id}
                      onChange={() => handleSelectPlan(plan.id)}
                      className="accent-plat-500"
                    />
                    <div className="flex-1">
                      <span className="text-sm text-dark-200">{plan.name}</span>
                      <span className="text-xs text-dark-500 ml-2">
                        ({DEBT_STRATEGIES[plan.strategy]})
                      </span>
                    </div>
                    {plan.monthly_payment && (
                      <span className="mono text-sm text-dark-300">{formatCurrency(plan.monthly_payment)}/mes</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* ── AHORRO: Selector de metas ── */}
      {form.type === 'savings' && savingsGoals.length > 0 && (
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Meta de ahorro</label>
          <select
            value={form.savings_goal_id || ''}
            onChange={e => e.target.value ? handleSelectSavingsGoal(e.target.value) : handleTypeChange('savings')}
            className={selectClass}
          >
            <option value="">Seleccionar...</option>
            {savingsGoals.map(g => (
              <option key={g.id} value={g.id}>
                {g.icon} {g.name} — {formatCurrency(g.current_amount)}/{formatCurrency(g.target_amount)}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ── INGRESO: Selector de ingresos ── */}
      {form.type === 'income' && incomes.length > 0 && (
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Seleccionar ingreso</label>
          <select
            value={form.income_id || ''}
            onChange={e => e.target.value ? handleSelectIncome(e.target.value) : handleTypeChange('income')}
            className={selectClass}
          >
            <option value="">Personalizado...</option>
            {incomes.map(inc => (
              <option key={inc.id} value={inc.id}>
                {inc.category?.icon || '💰'} {inc.name} — {formatCurrency(inc.amount)}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ── CATEGORÍA: Para leisure, other, y tipos sin vínculo directo ── */}
      {['leisure', 'other'].includes(form.type) && (
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Categoría</label>
          <select
            value={form.category_id || ''}
            onChange={e => setForm(f => ({ ...f, category_id: e.target.value || null }))}
            className={selectClass}
          >
            <option value="">Sin categoría</option>
            {expenseCategories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Concepto (label) */}
      <div>
        <label className="block text-sm text-dark-400 mb-1.5">Concepto</label>
        <input
          type="text"
          value={form.label}
          onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
          placeholder="Ej: Arriendo, Cuota crédito..."
          className={inputClass}
        />
      </div>

      {/* Monto */}
      <div>
        <label className="block text-sm text-dark-400 mb-1.5">Monto</label>
        <input
          type="number"
          inputMode="numeric"
          value={form.amount}
          onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
          placeholder="0"
          disabled={form.type === 'debt_payment' && !useManualAmount && form.debt_plan_id}
          className={inputClass + ' mono' + (form.type === 'debt_payment' && !useManualAmount && form.debt_plan_id ? ' opacity-60' : '')}
        />
        {form.type === 'debt_payment' && !useManualAmount && form.debt_plan_id && (
          <p className="text-[11px] text-dark-500 mt-1">Monto definido por el plan de pago seleccionado</p>
        )}
      </div>

      <button
        type="submit"
        disabled={saving || !form.label || !form.amount}
        className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400 transition-colors disabled:opacity-50"
      >
        {saving ? 'Guardando...' : editItem ? 'Actualizar' : 'Agregar'}
      </button>
    </form>
  )
}
