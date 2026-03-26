import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import BottomNav from './components/BottomNav'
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
import More from './pages/More'

export default function App() {
  return (
    <div className="flex h-full">
      {/* Sidebar: solo visible en desktop (lg+) */}
      <Sidebar />

      <div className="flex flex-col flex-1 min-w-0">
        <main className="flex-1 overflow-y-auto pb-20 lg:pb-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/history" element={<History />} />
            <Route path="/add/:type" element={<AddTransaction />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/accounts/:id" element={<AccountDetail />} />
            <Route path="/fixed-expenses" element={<FixedExpenses />} />
            <Route path="/incomes" element={<Incomes />} />
            <Route path="/debts" element={<Debts />} />
            <Route path="/debts/:id" element={<DebtDetail />} />
            <Route path="/personas" element={<Personas />} />
            <Route path="/personas/:id" element={<PersonaDetail />} />
            <Route path="/savings" element={<Savings />} />
            <Route path="/savings/:id" element={<SavingsDetail />} />
            <Route path="/investments" element={<Investments />} />
            <Route path="/investments/:id" element={<InvestmentDetail />} />
            <Route path="/budgets" element={<Budgets />} />
            <Route path="/budgets/:id" element={<BudgetDetail />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/more" element={<More />} />
          </Routes>
        </main>

        {/* Bottom nav: solo visible en mobile (<lg) */}
        <BottomNav />
      </div>
    </div>
  )
}
