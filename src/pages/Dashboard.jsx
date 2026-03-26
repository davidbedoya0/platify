import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { TrendingUp, TrendingDown, Scale, ChevronLeft, ChevronRight, Landmark } from 'lucide-react'
import StatCard from '../components/StatCard'
import TransactionItem from '../components/TransactionItem'
import CategoryChart from '../components/CategoryChart'
import SpendingTrend from '../components/SpendingTrend'
import DailyStackedChart from '../components/DailyStackedChart'
import CategoryFilter from '../components/CategoryFilter'
import ProgressBar from '../components/ProgressBar'
import { getTransactions, getAccounts, getAccountBalance, getSavingsGoals, getDebts, getCategories, getSubcategories } from '../lib/supabase'
import { formatCurrency, formatMonth, getMonthRange, currentMonthStart, ACCOUNT_TYPES } from '../lib/utils'

export default function Dashboard() {
  const navigate = useNavigate()
  const [month, setMonth] = useState(currentMonthStart())
  const [stats, setStats] = useState({ income: 0, expense: 0, balance: 0 })
  const [totalBalance, setTotalBalance] = useState(0)
  const [accounts, setAccountsList] = useState([])
  const [balances, setBalances] = useState({})
  const [recentTx, setRecentTx] = useState([])
  const [categoryData, setCategoryData] = useState([])
  const [trendData, setTrendData] = useState([])
  const [dailyStackedData, setDailyStackedData] = useState([])
  const [dailyStackedKeys, setDailyStackedKeys] = useState([])
  const [savingsGoals, setSavingsGoals] = useState([])
  const [debtSummary, setDebtSummary] = useState({ totalOwed: 0, paidThisMonth: 0 })
  const [allTransactions, setAllTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategoryIds, setSelectedCategoryIds] = useState(null) // null = not initialized yet
  const [loading, setLoading] = useState(true)

  // Keep a ref to categories so recalculate always has the latest
  const categoriesRef = useRef([])
  categoriesRef.current = categories

  const changeMonth = (delta) => {
    const d = new Date(month + 'T00:00:00')
    d.setMonth(d.getMonth() + delta)
    setMonth(d.toISOString().split('T')[0])
  }

  useEffect(() => {
    loadData()
  }, [month])

  // Recalcular cuando cambia el filtro de categorías
  useEffect(() => {
    if (selectedCategoryIds === null) return // not initialized yet
    if (!allTransactions.length && !loading) return
    recalculate(allTransactions, selectedCategoryIds)
  }, [selectedCategoryIds])

  function recalculate(transactions, selCatIds) {
    const monthDate = new Date(month + 'T00:00:00')
    const numDays = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate()

    // Determine if filter is active
    const expenseCats = categoriesRef.current.filter(c => c.type === 'expense')
    const allExpenseCatIds = expenseCats.map(c => c.id)
    const isAllSelected = !selCatIds || selCatIds.length >= allExpenseCatIds.length
    const selectedSet = new Set(selCatIds || [])

    // Filter only affects expense transactions for charts
    // Income stats always use all transactions
    const allIncomeTx = transactions.filter(t => t.type === 'income')
    const income = allIncomeTx.reduce((s, t) => s + Number(t.amount), 0)

    // Expense transactions filtered by selected categories
    const allExpenseTxRaw = transactions.filter(t => t.type === 'expense')
    const allExpenseTx = isAllSelected
      ? allExpenseTxRaw
      : allExpenseTxRaw.filter(t => {
          if (!t.category_id) return true // sin categoría siempre se incluye
          return selectedSet.has(t.category_id)
        })

    const expense = allExpenseTx.reduce((s, t) => s + Number(t.amount), 0)
    setStats({ income, expense, balance: income - expense })

    // === Nested pie data (categorías + subcategorías) ===
    const catMap = {}
    const deudaCat = allExpenseTx.find(t => t.category?.name === 'Deuda')?.category
    const deudaKey = deudaCat?.id || 'debt-uncategorized'

    allExpenseTx.forEach(t => {
      const isDebtWithoutCat = !t.category && t.debt_id
      const catName = t.category?.name || (isDebtWithoutCat ? 'Deuda' : null)
      if (!catName) return

      const key = isDebtWithoutCat ? deudaKey : t.category.id
      if (!catMap[key]) {
        catMap[key] = {
          name: catName,
          value: 0,
          color: t.category?.color || (deudaCat?.color || '#64748b'),
          subcategories: {},
        }
      }
      catMap[key].value += Number(t.amount)

      if (t.subcategory) {
        const subKey = t.subcategory.id
        if (!catMap[key].subcategories[subKey]) {
          catMap[key].subcategories[subKey] = {
            name: t.subcategory.name,
            value: 0,
            color: t.subcategory.color || catMap[key].color,
          }
        }
        catMap[key].subcategories[subKey].value += Number(t.amount)
      }
    })

    const nestedData = Object.values(catMap)
      .sort((a, b) => b.value - a.value)
      .map(cat => ({
        ...cat,
        subcategories: Object.values(cat.subcategories).sort((a, b) => b.value - a.value),
      }))
    setCategoryData(nestedData)

    // === Stacked bar data (por día, por categoría) ===
    const dailyCatMap = {} // { day: { catName: amount } }
    const catColorMap = {} // { catName: color }

    allExpenseTx.forEach(t => {
      const day = new Date(t.date + 'T00:00:00').getDate()
      const isDebtWithoutCat = !t.category && t.debt_id
      const catName = t.category?.name || (isDebtWithoutCat ? 'Deuda' : 'Sin categoría')
      const catColor = t.category?.color || (isDebtWithoutCat ? (deudaCat?.color || '#64748b') : '#64748b')

      if (!dailyCatMap[day]) dailyCatMap[day] = {}
      dailyCatMap[day][catName] = (dailyCatMap[day][catName] || 0) + Number(t.amount)
      if (!catColorMap[catName]) catColorMap[catName] = catColor
    })

    // Build data array: [{ day: '1', 'Alimentación': 5000, 'Transporte': 3000 }, ...]
    const barData = Array.from({ length: numDays }, (_, i) => {
      const day = i + 1
      const entry = { day: `${day}` }
      Object.keys(catColorMap).forEach(name => {
        entry[name] = dailyCatMap[day]?.[name] || 0
      })
      return entry
    })
    setDailyStackedData(barData)
    setDailyStackedKeys(Object.entries(catColorMap).map(([name, color]) => ({ name, color })))

    // === Cumulative trend ===
    const dailyExpense = {}
    allExpenseTx.forEach(t => {
      const day = new Date(t.date + 'T00:00:00').getDate()
      dailyExpense[day] = (dailyExpense[day] || 0) + Number(t.amount)
    })
    let cumulative = 0
    const trend = []
    for (let d = 1; d <= numDays; d++) {
      cumulative += dailyExpense[d] || 0
      trend.push({ date: `${d}`, amount: cumulative })
    }
    setTrendData(trend)
  }

  async function loadData() {
    setLoading(true)
    const { start, end } = getMonthRange(month)

    const [{ data: txs }, { data: catData }, { data: subData }] = await Promise.all([
      getTransactions({ date_from: start, date_to: end, limit: 500 }),
      getCategories(),
      getSubcategories(),
    ])

    const transactions = txs || []
    const cats = catData || []

    setAllTransactions(transactions)
    setCategories(cats)

    // Initialize selectedCategoryIds on first load (all expense categories)
    const expenseCatIds = cats.filter(c => c.type === 'expense').map(c => c.id)
    const currentSelected = selectedCategoryIds === null ? expenseCatIds : selectedCategoryIds
    if (selectedCategoryIds === null) {
      setSelectedCategoryIds(expenseCatIds)
    }

    recalculate(transactions, currentSelected)

    const { data: recent } = await getTransactions({ limit: 8 })
    setRecentTx(recent || [])

    const { data: accs } = await getAccounts()
    const accountsList = accs || []
    setAccountsList(accountsList)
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

    // Deudas summary
    const { data: debtsData } = await getDebts()
    const allDebts = debtsData || []
    const totalOwed = allDebts
      .filter(d => d.direction === 'owed' && d.is_active)
      .reduce((s, d) => s + Number(d.current_balance), 0)
    const paidThisMonth = transactions
      .filter(t => t.debt_id && t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount), 0)
    setDebtSummary({ totalOwed, paidThisMonth })

    const { data: goals } = await getSavingsGoals()
    setSavingsGoals((goals || []).filter(g => !g.is_completed).slice(0, 5))

    setLoading(false)
  }

  const expenseCategories = categories.filter(c => c.type === 'expense')

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-7xl mx-auto">
      {/* Header con selector de mes */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold lg:hidden">Platify</h1>
        <h1 className="text-xl font-bold hidden lg:block">Dashboard</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => changeMonth(-1)} className="p-1.5 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-lg transition-colors">
            <ChevronLeft size={20} />
          </button>
          <span className="text-sm text-dark-300 min-w-[130px] text-center font-medium">{formatMonth(month)}</span>
          <button onClick={() => changeMonth(1)} className="p-1.5 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-lg transition-colors">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* ── GRID RESPONSIVO ── */}
      <div className="space-y-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:space-y-0">

        {/* Balance total */}
        <div className="lg:col-span-4">
          <div className="glass-card p-5 text-center h-full flex flex-col justify-center">
            <p className="text-xs text-dark-500 mb-1">Balance total</p>
            <p className="mono text-2xl lg:text-3xl text-dark-100">{formatCurrency(totalBalance)}</p>
            {accounts.length > 0 && (
              <div className="hidden lg:block mt-4 space-y-2 border-t border-dark-700/30 pt-3">
                {accounts.slice(0, 4).map(acc => (
                  <div key={acc.id} className="flex items-center justify-between text-xs">
                    <span className="text-dark-400">{ACCOUNT_TYPES[acc.type]?.icon} {acc.name}</span>
                    <span className="mono text-dark-300">{formatCurrency(balances[acc.id] || 0)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Stat cards */}
        <div className="lg:col-span-8 grid grid-cols-3 gap-3">
          <StatCard icon={TrendingUp} label="Ingresos" amount={stats.income} type="income" />
          <StatCard icon={TrendingDown} label="Gastos" amount={stats.expense} type="expense" />
          <StatCard icon={Scale} label="Balance" amount={stats.balance} type="balance" />
        </div>

        {/* Deudas resumen */}
        {debtSummary.totalOwed > 0 && (
          <div className="lg:col-span-4">
            <div className="glass-card p-4 lg:p-5 space-y-2 h-full">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Landmark size={16} className="text-dark-400" />
                  <h2 className="text-sm font-semibold text-dark-300">Deudas</h2>
                </div>
                <button onClick={() => navigate('/debts')} className="text-xs text-plat-500">Ver todas</button>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-dark-500">Saldo pendiente</span>
                <span className="mono text-danger">{formatCurrency(debtSummary.totalOwed)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-dark-500">Pagado este mes</span>
                <span className="mono text-emerald">{formatCurrency(debtSummary.paidThisMonth)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Gastos por categoría — Nested Pie + Filtro */}
        {categoryData.length > 0 && (
          <div className={debtSummary.totalOwed > 0 ? 'lg:col-span-8' : 'lg:col-span-6'}>
            <div className="glass-card p-4 lg:p-6 h-full">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-dark-300">Gastos por categoría</h2>
                {expenseCategories.length > 0 && (
                  <CategoryFilter
                    categories={expenseCategories}
                    selectedIds={selectedCategoryIds || []}
                    onChange={setSelectedCategoryIds}
                  />
                )}
              </div>
              <CategoryChart data={categoryData} />
            </div>
          </div>
        )}

        {/* Gastos por día — Stacked Columns */}
        {dailyStackedKeys.length > 0 && (
          <div className="lg:col-span-6">
            <div className="glass-card p-4 lg:p-6 h-full">
              <h2 className="text-sm font-semibold text-dark-300 mb-3">Gastos por día</h2>
              <DailyStackedChart data={dailyStackedData} categoryKeys={dailyStackedKeys} />
            </div>
          </div>
        )}

        {/* Tendencia de gasto acumulado */}
        {trendData.length > 0 && trendData.some(d => d.amount > 0) && (
          <div className="lg:col-span-6">
            <div className="glass-card p-4 lg:p-6 h-full">
              <h2 className="text-sm font-semibold text-dark-300 mb-3">Gasto acumulado</h2>
              <SpendingTrend data={trendData} />
            </div>
          </div>
        )}

        {/* Metas de ahorro */}
        {savingsGoals.length > 0 && (
          <div className="lg:col-span-4">
            <div className="glass-card p-4 lg:p-5 space-y-3 h-full">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-semibold text-dark-300">Metas de ahorro</h2>
                <button onClick={() => navigate('/savings')} className="text-xs text-plat-500 hidden lg:inline">Ver todas</button>
              </div>
              {savingsGoals.map(g => (
                <div key={g.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-dark-300">{g.icon} {g.name}</span>
                    <span className="mono text-dark-400">{formatCurrency(g.current_amount)} / {formatCurrency(g.target_amount)}</span>
                  </div>
                  <ProgressBar current={g.current_amount} target={g.target_amount} size="sm" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Últimas transacciones */}
        <div className={savingsGoals.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'}>
          <div className="glass-card p-4 lg:p-5 h-full">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-sm font-semibold text-dark-300">Últimas transacciones</h2>
              <button onClick={() => navigate('/history')} className="text-xs text-plat-500">Ver todo</button>
            </div>
            {recentTx.length > 0 ? (
              <div className="space-y-1">
                {recentTx.map(tx => (
                  <TransactionItem key={tx.id} transaction={tx} onClick={() => navigate('/history')} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-dark-500 text-center py-4">No hay transacciones aún</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
