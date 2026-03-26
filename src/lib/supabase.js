import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null

// ── Helpers genéricos ──

async function query(table, options = {}) {
  if (!supabase) return { data: [], error: { message: 'Supabase no configurado' } }
  let q = supabase.from(table).select(options.select || '*')
  if (options.eq) Object.entries(options.eq).forEach(([k, v]) => { q = q.eq(k, v) })
  if (options.in) Object.entries(options.in).forEach(([k, v]) => { q = q.in(k, v) })
  if (options.gte) Object.entries(options.gte).forEach(([k, v]) => { q = q.gte(k, v) })
  if (options.lte) Object.entries(options.lte).forEach(([k, v]) => { q = q.lte(k, v) })
  if (options.ilike) Object.entries(options.ilike).forEach(([k, v]) => { q = q.ilike(k, `%${v}%`) })
  if (options.order) q = q.order(options.order.column, { ascending: options.order.ascending ?? false })
  else q = q.order('created_at', { ascending: false })
  if (options.limit) q = q.limit(options.limit)
  if (options.offset) q = q.range(options.offset, options.offset + (options.limit || 20) - 1)
  return q
}

async function getById(table, id, select) {
  if (!supabase) return { data: null, error: { message: 'Supabase no configurado' } }
  return supabase.from(table).select(select || '*').eq('id', id).single()
}

async function insert(table, data) {
  if (!supabase) return { data: null, error: { message: 'Supabase no configurado' } }
  return supabase.from(table).insert(data).select().single()
}

async function update(table, id, data) {
  if (!supabase) return { data: null, error: { message: 'Supabase no configurado' } }
  return supabase.from(table).update(data).eq('id', id).select().single()
}

async function remove(table, id) {
  if (!supabase) return { data: null, error: { message: 'Supabase no configurado' } }
  return supabase.from(table).delete().eq('id', id)
}

// ── Cuentas ──

export const getAccounts = () => query('accounts', { order: { column: 'name', ascending: true } })
export const getAccount = (id) => getById('accounts', id)
export const createAccount = (data) => insert('accounts', data)
export const updateAccount = (id, data) => update('accounts', id, data)
export const deleteAccount = (id) => remove('accounts', id)

export async function getAccountBalance(accountId) {
  if (!supabase) return { data: 0, error: null }
  const { data, error } = await supabase.rpc('get_account_balance', { p_account_id: accountId })
  return { data: data ?? 0, error }
}

// ── Categorías ──

export const getCategories = () => query('categories', { order: { column: 'name', ascending: true } })
export const getCategoriesByType = (type) => query('categories', { eq: { type }, order: { column: 'name', ascending: true } })
export const createCategory = (data) => insert('categories', data)
export const updateCategory = (id, data) => update('categories', id, data)
export const deleteCategory = (id) => remove('categories', id)

export async function getOrCreateDebtCategory() {
  if (!supabase) return null
  const { data } = await supabase.from('categories')
    .select('id').eq('name', 'Deuda').eq('type', 'expense').limit(1).single()
  if (data) return data.id
  const { data: created } = await supabase.from('categories')
    .insert({ name: 'Deuda', type: 'expense', icon: '🏦', color: '#64748b' })
    .select('id').single()
  return created?.id || null
}

// ── Transacciones ──

// PostgREST requiere disambiguar el FK porque transactions tiene 2 FKs a accounts (account_id y to_account_id)
const TX_SELECT_FULL = '*, category:categories(*), subcategory:subcategories(*), account:accounts!account_id(*), to_account:accounts!to_account_id(*), debt:debts(*), persona:personas(*), fixed_expense:fixed_expenses(*), budget_item:budget_items(*)'
const TX_SELECT_BASE = '*, category:categories(*), account:accounts!account_id(*), to_account:accounts!to_account_id(*)'

export async function getTransactions(filters = {}) {
  function buildOpts(select) {
    const opts = { select, order: { column: 'date', ascending: false } }
    if (filters.type) opts.eq = { ...opts.eq, type: filters.type }
    if (filters.category_id) opts.eq = { ...opts.eq, category_id: filters.category_id }
    if (filters.account_id) opts.eq = { ...opts.eq, account_id: filters.account_id }
    if (filters.debt_id) opts.eq = { ...opts.eq, debt_id: filters.debt_id }
    if (filters.person_id) opts.eq = { ...opts.eq, person_id: filters.person_id }
    if (filters.fixed_expense_id) opts.eq = { ...opts.eq, fixed_expense_id: filters.fixed_expense_id }
    if (filters.budget_item_id) opts.eq = { ...opts.eq, budget_item_id: filters.budget_item_id }
    if (filters.subcategory_id) opts.eq = { ...opts.eq, subcategory_id: filters.subcategory_id }
    if (filters.date_from) opts.gte = { date: filters.date_from }
    if (filters.date_to) opts.lte = { ...opts.lte, date: filters.date_to }
    if (filters.search) opts.ilike = { description: filters.search }
    if (filters.limit) opts.limit = filters.limit
    if (filters.offset) opts.offset = filters.offset
    return opts
  }

  // Intentar con join a debts; si falla (debt_id no existe), usar select base
  const result = await query('transactions', buildOpts(TX_SELECT_FULL))
  if (result.error && !result.data) {
    return query('transactions', buildOpts(TX_SELECT_BASE))
  }
  return result
}

export async function getTransaction(id) {
  const result = await getById('transactions', id, TX_SELECT_FULL)
  if (result.error && !result.data) {
    return getById('transactions', id, TX_SELECT_BASE)
  }
  return result
}

export const createTransaction = (data) => insert('transactions', data)
export const updateTransaction = (id, data) => update('transactions', id, data)
export const deleteTransaction = (id) => remove('transactions', id)

// ── Gastos fijos ──

export const getFixedExpenses = () => query('fixed_expenses', { select: '*, category:categories(*), subcategory:subcategories(*), account:accounts(*), persona:personas(*)', order: { column: 'name', ascending: true } })
export const createFixedExpense = (data) => insert('fixed_expenses', data)
export const updateFixedExpense = (id, data) => update('fixed_expenses', id, data)
export const deleteFixedExpense = (id) => remove('fixed_expenses', id)

// ── Ingresos ──

export const getIncomes = () => query('incomes', { select: '*, category:categories(*), subcategory:subcategories(*), account:accounts(*), persona:personas(*)', order: { column: 'created_at', ascending: false } })
export const getIncomesByType = (type) => query('incomes', { eq: { type }, select: '*, category:categories(*), subcategory:subcategories(*), account:accounts(*), persona:personas(*)' })
export const createIncome = (data) => insert('incomes', data)
export const updateIncome = (id, data) => update('incomes', id, data)
export const deleteIncome = (id) => remove('incomes', id)

// ── Deudas ──

export const getDebts = () => query('debts', { select: '*, persona:personas(*)', order: { column: 'name', ascending: true } })
export const getDebt = (id) => getById('debts', id, '*, persona:personas(*)')
export const createDebt = (data) => insert('debts', data)
export const updateDebt = (id, data) => update('debts', id, data)
export const deleteDebt = (id) => remove('debts', id)

// ── Planes de pago ──

export const getDebtPlans = (debtId) => query('debt_payment_plans', { eq: { debt_id: debtId } })
export const createDebtPlan = (data) => insert('debt_payment_plans', data)
export const updateDebtPlan = (id, data) => update('debt_payment_plans', id, data)
export const deleteDebtPlan = (id) => remove('debt_payment_plans', id)

// ── Pagos de deuda ──

export const getDebtPayments = (debtId) => query('debt_payments', { eq: { debt_id: debtId }, select: '*, account:accounts(*)', order: { column: 'date', ascending: false } })
export const createDebtPayment = (data) => insert('debt_payments', data)
export const updateDebtPayment = (id, data) => update('debt_payments', id, data)
export const deleteDebtPayment = (id) => remove('debt_payments', id)

// ── Metas de ahorro ──

export const getSavingsGoals = () => query('savings_goals', { order: { column: 'created_at', ascending: false } })
export const getSavingsGoal = (id) => getById('savings_goals', id)
export const createSavingsGoal = (data) => insert('savings_goals', data)
export const updateSavingsGoal = (id, data) => update('savings_goals', id, data)
export const deleteSavingsGoal = (id) => remove('savings_goals', id)

// ── Aportes a ahorro ──

export const getContributions = (goalId) => query('savings_contributions', { eq: { savings_goal_id: goalId }, select: '*, from_account:accounts(*)', order: { column: 'date', ascending: false } })
export const createContribution = (data) => insert('savings_contributions', data)

// ── Inversiones ──

export const getInvestments = () => query('investments', { order: { column: 'created_at', ascending: false } })
export const getInvestment = (id) => getById('investments', id)
export const createInvestment = (data) => insert('investments', data)
export const updateInvestment = (id, data) => update('investments', id, data)
export const deleteInvestment = (id) => remove('investments', id)

// ── Movimientos de inversión ──

export const getInvestmentMovements = (investmentId) => query('investment_movements', { eq: { investment_id: investmentId }, select: '*, account:accounts(*)', order: { column: 'date', ascending: false } })
export const createInvestmentMovement = (data) => insert('investment_movements', data)

// ── Presupuestos ──

export const getBudgets = () => query('budgets', { order: { column: 'month', ascending: false } })
export const getBudget = (id) => getById('budgets', id)

export async function getBudgetsByMonth(month) {
  if (!supabase) return { data: [], error: null }
  return supabase.from('budgets')
    .select('*')
    .eq('month', month)
    .order('is_principal', { ascending: false })
    .order('created_at', { ascending: false })
}

export async function setBudgetPrincipal(budgetId, month) {
  if (!supabase) return { data: null, error: { message: 'Supabase no configurado' } }
  await supabase.from('budgets')
    .update({ is_principal: false })
    .eq('month', month)
    .eq('is_principal', true)
  return supabase.from('budgets')
    .update({ is_principal: true })
    .eq('id', budgetId)
    .select()
    .single()
}

export const createBudget = (data) => insert('budgets', data)
export const updateBudget = (id, data) => update('budgets', id, data)
export const deleteBudget = (id) => remove('budgets', id)

// ── Items de presupuesto ──

export const getBudgetItems = (budgetId) => query('budget_items', { eq: { budget_id: budgetId }, select: '*, category:categories(*), fixed_expense:fixed_expenses(*, category:categories(*)), debt:debts(*), debt_plan:debt_payment_plans(*), savings_goal:savings_goals(*), income:incomes(*)' })

// Obtener items de presupuesto para un mes dado (para asociar transacciones)
export async function getBudgetItemsByMonth(month) {
  if (!supabase) return { data: [], error: null }
  // Buscar presupuestos del mes (preferir principal)
  const { data: budgets } = await supabase.from('budgets')
    .select('id, name, is_principal')
    .eq('month', month)
    .order('is_principal', { ascending: false })
  if (!budgets || budgets.length === 0) return { data: [], error: null }
  const budgetIds = budgets.map(b => b.id)
  const { data: items, error } = await supabase.from('budget_items')
    .select('*, category:categories(*), budget:budgets(id, name, is_principal)')
    .in('budget_id', budgetIds)
    .order('type')
  return { data: items || [], error }
}
export const createBudgetItem = (data) => insert('budget_items', data)
export const updateBudgetItem = (id, data) => update('budget_items', id, data)
export const deleteBudgetItem = (id) => remove('budget_items', id)

// ── Actualizaciones de balance ──

export const getBalanceUpdates = (accountId) => query('balance_updates', { eq: { account_id: accountId }, order: { column: 'date', ascending: true } })
export const createBalanceUpdate = (data) => insert('balance_updates', data)
export const updateBalanceUpdate = (id, data) => update('balance_updates', id, data)
export const deleteBalanceUpdate = (id) => remove('balance_updates', id)

export async function getOrCreateUnidentifiedCategory() {
  if (!supabase) return null
  const { data } = await supabase.from('categories')
    .select('id').eq('name', 'No Identificado').eq('type', 'expense').limit(1).single()
  if (data) return data.id
  const { data: created } = await supabase.from('categories')
    .insert({ name: 'No Identificado', type: 'expense', icon: '❓', color: '#9ca3af' })
    .select('id').single()
  return created?.id || null
}

// ── Subcategorías ──

export const getSubcategories = () => query('subcategories', { order: { column: 'name', ascending: true } })
export const createSubcategory = (data) => insert('subcategories', data)
export const updateSubcategory = (id, data) => update('subcategories', id, data)
export const deleteSubcategory = (id) => remove('subcategories', id)

// ── Personas ──

export const getPersonas = () => query('personas', { order: { column: 'name', ascending: true } })
export const getPersona = (id) => getById('personas', id)
export const createPersona = (data) => insert('personas', data)
export const updatePersona = (id, data) => update('personas', id, data)
export const deletePersona = (id) => remove('personas', id)

// ── RPCs ──

export async function getDebtAmortization(debtId, planId) {
  if (!supabase) return { data: [], error: null }
  return supabase.rpc('get_debt_amortization', { p_debt_id: debtId, p_plan_id: planId })
}

export async function getMonthlyBudgetSummary(month) {
  if (!supabase) return { data: [], error: null }
  return supabase.rpc('get_monthly_budget_summary', { p_month: month })
}

export async function createTransfer(fromAccount, toAccount, amount, description, date) {
  if (!supabase) return { data: null, error: { message: 'Supabase no configurado' } }
  return supabase.rpc('create_transfer', {
    p_from_account: fromAccount,
    p_to_account: toAccount,
    p_amount: amount,
    p_description: description,
    p_date: date
  })
}
