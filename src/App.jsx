import { useState, useEffect, useCallback } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import TopNav from './components/TopNav'
import CommandPalette from './components/CommandPalette'
import ComingSoon from './components/ComingSoon'
import LandingPage from './pages/LandingPage'

// Existing pages (will be progressively redesigned)
import Dashboard from './pages/Dashboard'
import History from './pages/History'
import AddTransaction from './pages/AddTransaction'
import Accounts from './pages/Accounts'
import AccountDetail from './pages/AccountDetail'
import FixedExpenses from './pages/FixedExpenses'
import Incomes from './pages/Incomes'
import Debts from './pages/Debts'
import DebtDetail from './pages/DebtDetail'
import Savings from './pages/Savings'
import SavingsDetail from './pages/SavingsDetail'
import Investments from './pages/Investments'
import InvestmentDetail from './pages/InvestmentDetail'
import Budgets from './pages/Budgets'
import BudgetDetail from './pages/BudgetDetail'
import Personas from './pages/Personas'
import PersonaDetail from './pages/PersonaDetail'
import Settings from './pages/Settings'

function AppShell() {
  const [commandOpen, setCommandOpen] = useState(false)

  const openCommand = useCallback(() => setCommandOpen(true), [])
  const closeCommand = useCallback(() => setCommandOpen(false), [])

  // Global ⌘K shortcut
  useEffect(() => {
    function handleKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandOpen(open => !open)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <div className="min-h-screen bg-bg-base">
      <TopNav onOpenCommand={openCommand} />
      <CommandPalette isOpen={commandOpen} onClose={closeCommand} />

      <main className="pb-20 lg:pb-0">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="history" element={<History />} />
          <Route path="add/:type" element={<AddTransaction />} />
          <Route path="accounts" element={<Accounts />} />
          <Route path="accounts/:id" element={<AccountDetail />} />
          <Route path="fixed-expenses" element={<FixedExpenses />} />
          <Route path="incomes" element={<Incomes />} />
          <Route path="debts" element={<Debts />} />
          <Route path="debts/:id" element={<DebtDetail />} />
          <Route path="personas" element={<Personas />} />
          <Route path="personas/:id" element={<PersonaDetail />} />
          <Route path="savings" element={<Savings />} />
          <Route path="savings/:id" element={<SavingsDetail />} />
          <Route path="investments" element={<Investments />} />
          <Route path="investments/:id" element={<InvestmentDetail />} />
          <Route path="budgets" element={<Budgets />} />
          <Route path="budgets/:id" element={<BudgetDetail />} />
          <Route path="settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  const location = useLocation()

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/app/*" element={<AppShell />} />

      {/* Legacy routes redirect — keep old bookmarks working */}
      <Route path="/history" element={<RedirectToApp path="history" />} />
      <Route path="/accounts" element={<RedirectToApp path="accounts" />} />
      <Route path="/accounts/:id" element={<RedirectToApp path="accounts" />} />
      <Route path="/add/:type" element={<RedirectToApp path="add/expense" />} />
      <Route path="/budgets" element={<RedirectToApp path="budgets" />} />
      <Route path="/settings" element={<RedirectToApp path="settings" />} />
      <Route path="/more" element={<RedirectToApp path="" />} />
    </Routes>
  )
}

// Simple redirect component for legacy routes
function RedirectToApp({ path }) {
  const location = useLocation()
  useEffect(() => {
    window.location.replace(`/app/${path}`)
  }, [path])
  return null
}
