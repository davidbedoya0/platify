import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, Cell
} from 'recharts'
import {
  getTransactions, getAccounts, getAccountBalance, getSavingsGoals,
  getDebts, getCategories, getFixedExpenses, getBudgetsByMonth, getBudgetItems
} from '../lib/supabase'
import {
  formatCurrency, formatCompact, formatMonth, getMonthRange,
  currentMonthStart, cn
} from '../lib/utils'

/* ═══════════════════════════════════════════
   TOOLTIP SHARED
   ═══════════════════════════════════════════ */
function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-raised border border-border-default rounded-lg px-3 py-2 text-xs shadow-2xl shadow-black/50">
      {label && <p className="text-text-muted mb-1">{label}</p>}
      {payload.filter(p => p.value > 0).map((p, i) => (
        <p key={i} className="mono font-semibold" style={{ color: p.color || p.fill || '#F1F5F9' }}>
          {p.name && <span className="text-text-tertiary font-normal mr-1">{p.name}:</span>}
          {formatter ? formatter(p.value) : formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

/* ═══════════════════════════════════════════
   MAIN DASHBOARD
   ═══════════════════════════════════════════ */
export default function Dashboard() {
  const navigate = useNavigate()
  const [month, setMonth] = useState(currentMonthStart())
  const [loading, setLoading] = useState(true)

  // Data
  const [totalBalance, setTotalBalance] = useState(0)
  const [accounts, setAccounts] = useState([])
  const [balances, setBalances] = useState({})
  const [income, setIncome] = useState(0)
  const [expense, setExpense] = useState(0)
  const [categoryBreakdown, setCategoryBreakdown] = useState([])
  const [cashFlowData, setCashFlowData] = useState([])
  const [velocityData, setVelocityData] = useState(null)
  const [savingsGoals, setSavingsGoals] = useState([])
  const [debtSummary, setDebtSummary] = useState({ total: 0, paid: 0, count: 0 })
  const [recentTx, setRecentTx] = useState([])
  const [fixedExpenses, setFixedExpenses] = useState([])
  const [budgetExecution, setBudgetExecution] = useState(null)
  const [prevMonthExpense, setPrevMonthExpense] = useState(0)

  const changeMonth = (d) => {
    const dt = new Date(month + 'T00:00:00')
    dt.setMonth(dt.getMonth() + d)
    setMonth(dt.toISOString().split('T')[0])
  }

  useEffect(() => { loadData() }, [month])

  async function loadData() {
    setLoading(true)
    const { start, end } = getMonthRange(month)
    const monthDate = new Date(month + 'T00:00:00')
    const numDays = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate()
    const today = new Date()
    const currentDay = today.getFullYear() === monthDate.getFullYear() && today.getMonth() === monthDate.getMonth()
      ? today.getDate() : numDays

    // Previous month for comparison
    const prevMonthDate = new Date(monthDate)
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1)
    const prevStart = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), 1).toISOString().split('T')[0]
    const prevEnd = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth() + 1, 0).toISOString().split('T')[0]

    const [
      { data: txs },
      { data: prevTxs },
      { data: catData },
      { data: accs },
      { data: debtsData },
      { data: goals },
      { data: fixedExp },
      { data: budgets },
    ] = await Promise.all([
      getTransactions({ date_from: start, date_to: end, limit: 500 }),
      getTransactions({ date_from: prevStart, date_to: prevEnd, limit: 500 }),
      getCategories(),
      getAccounts(),
      getDebts(),
      getSavingsGoals(),
      getFixedExpenses(),
      getBudgetsByMonth(month),
    ])

    const transactions = txs || []
    const prevTransactions = prevTxs || []

    // ── Income / Expense ──
    const inc = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const exp = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    setIncome(inc)
    setExpense(exp)

    const prevExp = prevTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    setPrevMonthExpense(prevExp)

    // ── Cash flow by day (income vs expense) ──
    const dailyMap = {}
    for (let d = 1; d <= numDays; d++) dailyMap[d] = { day: d, income: 0, expense: 0 }
    transactions.forEach(t => {
      const day = new Date(t.date + 'T00:00:00').getDate()
      if (dailyMap[day]) {
        if (t.type === 'income') dailyMap[day].income += Number(t.amount)
        else if (t.type === 'expense') dailyMap[day].expense += Number(t.amount)
      }
    })
    setCashFlowData(Object.values(dailyMap))

    // ── Spending velocity ──
    const dailyBudget = inc > 0 ? inc / numDays : 0
    const avgDailySpend = currentDay > 0 ? exp / currentDay : 0
    const projectedTotal = avgDailySpend * numDays
    setVelocityData({
      dailyBudget,
      avgDailySpend,
      currentDay,
      numDays,
      projectedTotal,
      daysLeft: numDays - currentDay,
      remainingBudget: inc - exp,
    })

    // ── Category breakdown (horizontal bars) ──
    const catMap = {}
    transactions.filter(t => t.type === 'expense').forEach(t => {
      const name = t.category?.name || 'Sin categoría'
      const color = t.category?.color || '#64748b'
      if (!catMap[name]) catMap[name] = { name, value: 0, color }
      catMap[name].value += Number(t.amount)
    })
    setCategoryBreakdown(Object.values(catMap).sort((a, b) => b.value - a.value).slice(0, 8))

    // ── Accounts & Balances ──
    const accountsList = accs || []
    setAccounts(accountsList)
    if (accountsList.length) {
      let total = 0
      const bals = {}
      for (const acc of accountsList) {
        const { data: bal } = await getAccountBalance(acc.id)
        const b = Number(bal || 0)
        bals[acc.id] = b
        total += b
      }
      setBalances(bals)
      setTotalBalance(total)
    }

    // ── Debts ──
    const allDebts = debtsData || []
    const activeDebts = allDebts.filter(d => d.direction === 'owed' && d.is_active)
    const totalOwed = activeDebts.reduce((s, d) => s + Number(d.current_balance), 0)
    const paidThisMonth = transactions.filter(t => t.debt_id && t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    setDebtSummary({ total: totalOwed, paid: paidThisMonth, count: activeDebts.length })

    // ── Savings ──
    setSavingsGoals((goals || []).filter(g => !g.is_completed).slice(0, 4))

    // ── Recent TX ──
    const { data: recent } = await getTransactions({ limit: 6 })
    setRecentTx(recent || [])

    // ── Fixed expenses ──
    setFixedExpenses((fixedExp || []).filter(f => f.is_active).slice(0, 5))

    // ── Budget execution ──
    const budgetList = budgets || []
    if (budgetList.length > 0) {
      const principal = budgetList.find(b => b.is_principal) || budgetList[0]
      const { data: items } = await getBudgetItems(principal.id)
      if (items && items.length > 0) {
        const totalBudgeted = items.filter(i => i.type !== 'income').reduce((s, i) => s + Number(i.amount || 0), 0)
        const totalExecuted = exp
        setBudgetExecution({ name: principal.name, budgeted: totalBudgeted, executed: totalExecuted, pct: totalBudgeted > 0 ? (totalExecuted / totalBudgeted) * 100 : 0 })
      }
    }

    setLoading(false)
  }

  // ── Computed values ──
  const netFlow = income - expense
  const savingsRate = income > 0 ? ((income - expense) / income) * 100 : 0
  const expenseChange = prevMonthExpense > 0 ? ((expense - prevMonthExpense) / prevMonthExpense) * 100 : 0

  // ── Skeleton ──
  const Skeleton = ({ className }) => <div className={cn('skeleton', className)} />

  if (loading) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-6 space-y-5">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-12 gap-4">
          <Skeleton className="col-span-12 h-28" />
          <Skeleton className="col-span-8 h-72" />
          <Skeleton className="col-span-4 h-72" />
          <Skeleton className="col-span-6 h-64" />
          <Skeleton className="col-span-6 h-64" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-6 space-y-5">

      {/* ═══════════════════════════════════════
          ROW 0 — MONTH NAVIGATOR
          ═══════════════════════════════════════ */}
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-lg font-bold text-text-primary">Resumen financiero</h1>
        <div className="flex items-center rounded-lg border border-border-subtle bg-bg-raised">
          <button onClick={() => changeMonth(-1)} className="px-2.5 py-2 text-text-tertiary hover:text-text-primary transition-colors cursor-pointer">
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm text-text-secondary font-heading font-medium min-w-[130px] text-center">{formatMonth(month)}</span>
          <button onClick={() => changeMonth(1)} className="px-2.5 py-2 text-text-tertiary hover:text-text-primary transition-colors cursor-pointer">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════
          ROW 1 — FINANCIAL PULSE (numbers only, no icons)
          ═══════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-px rounded-2xl overflow-hidden border border-border-subtle bg-border-subtle">
        {/* Net Worth */}
        <div className="bg-bg-overlay p-5 lg:col-span-1">
          <p className="text-[11px] text-text-muted uppercase tracking-wider mb-2 font-heading">Patrimonio neto</p>
          <p className="mono text-2xl font-bold text-text-primary leading-tight">{formatCompact(totalBalance - debtSummary.total)}</p>
          <p className="text-[11px] text-text-muted mt-1">{accounts.length} cuentas</p>
        </div>
        {/* Income */}
        <div className="bg-bg-overlay p-5">
          <p className="text-[11px] text-text-muted uppercase tracking-wider mb-2 font-heading">Ingresos</p>
          <p className="mono text-2xl font-bold text-income leading-tight">{formatCompact(income)}</p>
          <p className="text-[11px] text-text-muted mt-1">este mes</p>
        </div>
        {/* Expense */}
        <div className="bg-bg-overlay p-5">
          <p className="text-[11px] text-text-muted uppercase tracking-wider mb-2 font-heading">Gastos</p>
          <p className="mono text-2xl font-bold text-expense leading-tight">{formatCompact(expense)}</p>
          <p className={cn('text-[11px] mt-1', expenseChange > 0 ? 'text-expense' : expenseChange < 0 ? 'text-income' : 'text-text-muted')}>
            {expenseChange !== 0 ? `${expenseChange > 0 ? '+' : ''}${expenseChange.toFixed(0)}% vs mes anterior` : 'sin datos previos'}
          </p>
        </div>
        {/* Net flow */}
        <div className="bg-bg-overlay p-5">
          <p className="text-[11px] text-text-muted uppercase tracking-wider mb-2 font-heading">Flujo neto</p>
          <p className={cn('mono text-2xl font-bold leading-tight', netFlow >= 0 ? 'text-income' : 'text-expense')}>
            {netFlow >= 0 ? '+' : ''}{formatCompact(netFlow)}
          </p>
          <p className="text-[11px] text-text-muted mt-1">
            {savingsRate > 0 ? `${savingsRate.toFixed(0)}% tasa de ahorro` : 'déficit'}
          </p>
        </div>
        {/* Savings rate visual */}
        <div className="bg-bg-overlay p-5 col-span-2 lg:col-span-1">
          <p className="text-[11px] text-text-muted uppercase tracking-wider mb-2 font-heading">Tasa de ahorro</p>
          <div className="flex items-end gap-2">
            <p className={cn('mono text-2xl font-bold leading-tight', savingsRate >= 20 ? 'text-income' : savingsRate >= 0 ? 'text-warning' : 'text-expense')}>
              {savingsRate.toFixed(0)}%
            </p>
          </div>
          <div className="mt-2 h-1.5 bg-bg-muted rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all duration-700', savingsRate >= 20 ? 'bg-income' : savingsRate >= 0 ? 'bg-warning' : 'bg-expense')}
              style={{ width: `${Math.min(Math.max(savingsRate, 0), 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════
          ROW 2 — CASH FLOW + SPENDING VELOCITY
          ═══════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* Cash Flow Chart — income vs expense by day */}
        <div className="lg:col-span-8 rounded-2xl border border-border-subtle bg-bg-overlay p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading">Flujo de caja diario</h2>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-income" /> Ingresos</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-expense" /> Gastos</span>
            </div>
          </div>
          <div className="h-52">
            <ResponsiveContainer>
              <BarChart data={cashFlowData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#475569', fontSize: 10 }}
                  interval={Math.ceil(cashFlowData.length / 10)}
                />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#475569', fontSize: 10 }} tickFormatter={formatCompact} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                <Bar dataKey="income" fill="#10B981" radius={[2, 2, 0, 0]} barSize={6} name="Ingreso" />
                <Bar dataKey="expense" fill="#EF4444" radius={[2, 2, 0, 0]} barSize={6} name="Gasto" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spending Velocity — NEW feature */}
        {velocityData && (
          <div className="lg:col-span-4 rounded-2xl border border-border-subtle bg-bg-overlay p-5 flex flex-col">
            <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading mb-4">Ritmo de gasto</h2>

            {/* Gauge-like visual */}
            <div className="flex-1 flex flex-col justify-center space-y-4">
              {/* Daily spend vs daily budget */}
              <div>
                <div className="flex justify-between text-[11px] text-text-muted mb-1">
                  <span>Gasto diario promedio</span>
                  <span className="mono text-text-secondary">{formatCurrency(velocityData.avgDailySpend)}</span>
                </div>
                <div className="h-2 bg-bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full', velocityData.avgDailySpend <= velocityData.dailyBudget ? 'bg-income' : 'bg-expense')}
                    style={{ width: `${Math.min((velocityData.avgDailySpend / Math.max(velocityData.dailyBudget, 1)) * 100, 100)}%` }}
                  />
                </div>
                <p className="text-[10px] text-text-muted mt-0.5">Presupuesto diario: {formatCurrency(velocityData.dailyBudget)}</p>
              </div>

              {/* Projected end-of-month */}
              <div className="rounded-xl bg-bg-raised p-3">
                <p className="text-[11px] text-text-muted mb-1">Proyección fin de mes</p>
                <p className={cn('mono text-lg font-bold', velocityData.projectedTotal <= income ? 'text-income' : 'text-expense')}>
                  {formatCurrency(velocityData.projectedTotal)}
                </p>
                <p className="text-[10px] text-text-muted mt-0.5">
                  {velocityData.projectedTotal <= income
                    ? `Ahorrarías ${formatCurrency(income - velocityData.projectedTotal)}`
                    : `Excederías en ${formatCurrency(velocityData.projectedTotal - income)}`
                  }
                </p>
              </div>

              {/* Days left & remaining */}
              <div className="flex gap-3">
                <div className="flex-1 rounded-xl bg-bg-raised p-3">
                  <p className="text-[10px] text-text-muted">Quedan</p>
                  <p className="mono text-lg font-bold text-text-primary">{velocityData.daysLeft} <span className="text-xs text-text-muted font-normal">días</span></p>
                </div>
                <div className="flex-1 rounded-xl bg-bg-raised p-3">
                  <p className="text-[10px] text-text-muted">Disponible</p>
                  <p className={cn('mono text-lg font-bold', velocityData.remainingBudget >= 0 ? 'text-income' : 'text-expense')}>
                    {formatCompact(velocityData.remainingBudget)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════
          ROW 3 — CATEGORIES (horizontal bars) + BUDGET EXECUTION
          ═══════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* Category breakdown — horizontal bars, NOT pie chart */}
        {categoryBreakdown.length > 0 && (
          <div className="lg:col-span-7 rounded-2xl border border-border-subtle bg-bg-overlay p-5">
            <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading mb-4">Distribución de gastos</h2>
            <div className="space-y-3">
              {categoryBreakdown.map((cat, i) => {
                const pct = expense > 0 ? (cat.value / expense) * 100 : 0
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-text-primary">{cat.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="mono text-xs text-text-secondary">{formatCurrency(cat.value)}</span>
                        <span className="mono text-[11px] text-text-muted w-10 text-right">{pct.toFixed(0)}%</span>
                      </div>
                    </div>
                    <div className="h-2 bg-bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Right column: Budget + Debts */}
        <div className="lg:col-span-5 space-y-4">
          {/* Budget execution — NEW */}
          {budgetExecution && (
            <div className="rounded-2xl border border-border-subtle bg-bg-overlay p-5">
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading mb-3">Ejecución presupuestal</h2>
              <div className="flex items-end justify-between mb-2">
                <div>
                  <p className="text-sm text-text-secondary">{budgetExecution.name}</p>
                  <p className="mono text-lg font-bold text-text-primary">
                    {formatCurrency(budgetExecution.executed)}
                    <span className="text-text-muted text-sm font-normal"> / {formatCurrency(budgetExecution.budgeted)}</span>
                  </p>
                </div>
                <p className={cn('mono text-2xl font-bold', budgetExecution.pct <= 80 ? 'text-income' : budgetExecution.pct <= 100 ? 'text-warning' : 'text-expense')}>
                  {budgetExecution.pct.toFixed(0)}%
                </p>
              </div>
              <div className="h-3 bg-bg-muted rounded-full overflow-hidden">
                <div
                  className={cn('h-full rounded-full transition-all duration-700', budgetExecution.pct <= 80 ? 'bg-income' : budgetExecution.pct <= 100 ? 'bg-warning' : 'bg-expense')}
                  style={{ width: `${Math.min(budgetExecution.pct, 100)}%` }}
                />
              </div>
              <button onClick={() => navigate('/app/budgets')} className="text-xs text-accent-DEFAULT hover:text-accent-light mt-3 cursor-pointer transition-colors">
                Ver presupuesto completo
              </button>
            </div>
          )}

          {/* Debt overview */}
          {debtSummary.total > 0 && (
            <div className="rounded-2xl border border-border-subtle bg-bg-overlay p-5">
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading mb-3">Deudas activas</h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[10px] text-text-muted">Saldo total</p>
                  <p className="mono text-sm font-bold text-expense">{formatCompact(debtSummary.total)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-text-muted">Pagado</p>
                  <p className="mono text-sm font-bold text-income">{formatCompact(debtSummary.paid)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-text-muted">Activas</p>
                  <p className="mono text-sm font-bold text-text-primary">{debtSummary.count}</p>
                </div>
              </div>
              <button onClick={() => navigate('/app/debts')} className="text-xs text-accent-DEFAULT hover:text-accent-light mt-3 cursor-pointer transition-colors">
                Ver deudas
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════
          ROW 4 — SAVINGS RINGS + ACCOUNTS OVERVIEW
          ═══════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* Savings goals as rings */}
        {savingsGoals.length > 0 && (
          <div className="lg:col-span-6 rounded-2xl border border-border-subtle bg-bg-overlay p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading">Metas de ahorro</h2>
              <button onClick={() => navigate('/app/savings')} className="text-xs text-accent-DEFAULT hover:text-accent-light cursor-pointer transition-colors">Ver todas</button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {savingsGoals.map(g => {
                const pct = g.target_amount > 0 ? (g.current_amount / g.target_amount) * 100 : 0
                const radius = 36
                const circumference = 2 * Math.PI * radius
                const offset = circumference - (Math.min(pct, 100) / 100) * circumference
                return (
                  <div key={g.id} className="flex items-center gap-3 rounded-xl bg-bg-raised p-3">
                    <svg width="56" height="56" className="shrink-0 -rotate-90">
                      <circle cx="28" cy="28" r={radius} fill="none" stroke="var(--color-bg-muted)" strokeWidth="5" />
                      <circle
                        cx="28" cy="28" r={radius} fill="none"
                        stroke={pct >= 100 ? '#10B981' : '#6366F1'}
                        strokeWidth="5" strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        className="transition-all duration-700"
                      />
                    </svg>
                    <div className="min-w-0">
                      <p className="text-sm text-text-primary font-medium truncate">{g.name}</p>
                      <p className="mono text-xs text-text-secondary">{pct.toFixed(0)}%</p>
                      <p className="mono text-[10px] text-text-muted">{formatCompact(g.current_amount)} / {formatCompact(g.target_amount)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Accounts overview */}
        <div className={cn('rounded-2xl border border-border-subtle bg-bg-overlay p-5', savingsGoals.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12')}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading">Cuentas</h2>
            <button onClick={() => navigate('/app/accounts')} className="text-xs text-accent-DEFAULT hover:text-accent-light cursor-pointer transition-colors">Ver todas</button>
          </div>
          <div className="space-y-2">
            {accounts.map(acc => {
              const bal = balances[acc.id] || 0
              const pct = totalBalance > 0 ? (bal / totalBalance) * 100 : 0
              return (
                <div key={acc.id} className="flex items-center gap-3 py-2 group cursor-pointer hover:bg-bg-raised rounded-lg px-2 -mx-2 transition-colors" onClick={() => navigate(`/app/accounts/${acc.id}`)}>
                  <div className="w-2 h-8 rounded-full" style={{ background: bal >= 0 ? '#10B981' : '#EF4444', opacity: Math.max(pct / 100, 0.2) }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-primary font-medium truncate">{acc.name}</p>
                    <div className="h-1 bg-bg-muted rounded-full mt-1 overflow-hidden">
                      <div className="h-full bg-accent-DEFAULT/40 rounded-full" style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                  </div>
                  <p className={cn('mono text-sm font-semibold', bal >= 0 ? 'text-text-primary' : 'text-expense')}>{formatCurrency(bal)}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════
          ROW 5 — ACTIVITY TIMELINE + FIXED EXPENSES
          ═══════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* Recent activity as timeline */}
        <div className="lg:col-span-8 rounded-2xl border border-border-subtle bg-bg-overlay p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading">Actividad reciente</h2>
            <button onClick={() => navigate('/app/history')} className="text-xs text-accent-DEFAULT hover:text-accent-light cursor-pointer transition-colors">Ver historial</button>
          </div>
          {recentTx.length > 0 ? (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-[15px] top-2 bottom-2 w-px bg-border-subtle" />
              <div className="space-y-0">
                {recentTx.map((tx, i) => {
                  const color = tx.type === 'income' ? '#10B981' : tx.type === 'expense' ? '#EF4444' : '#6366F1'
                  return (
                    <div key={tx.id} className="flex items-start gap-4 py-2.5 group cursor-pointer hover:bg-bg-raised rounded-lg px-2 -mx-2 transition-colors relative" onClick={() => navigate('/app/history')}>
                      {/* Dot */}
                      <div className="w-[30px] flex justify-center pt-1 shrink-0 z-10">
                        <div className="w-2.5 h-2.5 rounded-full border-2" style={{ borderColor: color, background: 'var(--color-bg-overlay)' }} />
                      </div>
                      {/* Content */}
                      <div className="flex-1 min-w-0 flex items-center justify-between">
                        <div className="min-w-0">
                          <p className="text-sm text-text-primary font-medium truncate">{tx.description || tx.category?.name || 'Sin descripción'}</p>
                          <p className="text-[11px] text-text-muted">
                            {tx.account?.name}{tx.date && ` · ${new Date(tx.date + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}`}
                          </p>
                        </div>
                        <p className={cn('mono text-sm font-semibold shrink-0 ml-3', tx.type === 'income' ? 'text-income' : tx.type === 'expense' ? 'text-expense' : 'text-transfer')}>
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '↔'}{formatCurrency(tx.amount)}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <p className="text-sm text-text-muted text-center py-8">No hay actividad reciente</p>
          )}
        </div>

        {/* Fixed expenses — NEW on dashboard */}
        {fixedExpenses.length > 0 && (
          <div className="lg:col-span-4 rounded-2xl border border-border-subtle bg-bg-overlay p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider font-heading">Gastos fijos</h2>
              <button onClick={() => navigate('/app/fixed-expenses')} className="text-xs text-accent-DEFAULT hover:text-accent-light cursor-pointer transition-colors">Ver todos</button>
            </div>
            <div className="space-y-3">
              {fixedExpenses.map(fe => (
                <div key={fe.id} className="flex items-center justify-between py-1.5">
                  <div className="min-w-0">
                    <p className="text-sm text-text-primary truncate">{fe.name}</p>
                    <p className="text-[10px] text-text-muted capitalize">{fe.frequency === 'monthly' ? 'Mensual' : fe.frequency === 'biweekly' ? 'Quincenal' : fe.frequency}</p>
                  </div>
                  <p className="mono text-sm text-expense font-semibold shrink-0 ml-3">{formatCurrency(fe.amount)}</p>
                </div>
              ))}
              <div className="border-t border-border-subtle pt-2 flex justify-between">
                <span className="text-xs text-text-muted">Total mensual estimado</span>
                <span className="mono text-xs text-text-primary font-semibold">
                  {formatCurrency(fixedExpenses.reduce((s, f) => {
                    const amt = Number(f.amount)
                    if (f.frequency === 'biweekly') return s + amt * 2
                    if (f.frequency === 'weekly') return s + amt * 4
                    if (f.frequency === 'yearly') return s + amt / 12
                    return s + amt
                  }, 0))}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
