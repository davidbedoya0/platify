import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus } from 'lucide-react'
import Modal from '../components/Modal'
import AccountSelector from '../components/AccountSelector'
import ProgressBar from '../components/ProgressBar'
import { useToast } from '../components/Toast'
import { getSavingsGoal, updateSavingsGoal, getContributions, createContribution, getAccounts } from '../lib/supabase'
import { formatCurrency, formatDate, formatPercent } from '../lib/utils'

export default function SavingsDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [goal, setGoal] = useState(null)
  const [contributions, setContributions] = useState([])
  const [accounts, setAccounts] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ amount: '', from_account_id: '', notes: '' })

  useEffect(() => { loadData() }, [id])

  async function loadData() {
    const [gRes, cRes, aRes] = await Promise.all([getSavingsGoal(id), getContributions(id), getAccounts()])
    setGoal(gRes.data)
    setContributions(cRes.data || [])
    setAccounts(aRes.data || [])
  }

  async function handleContribution(e) {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!amount) return
    await createContribution({ savings_goal_id: id, amount, from_account_id: form.from_account_id || null, notes: form.notes || null })
    const newAmount = Number(goal.current_amount) + amount
    const updates = { current_amount: newAmount }
    if (newAmount >= goal.target_amount) updates.is_completed = true
    await updateSavingsGoal(id, updates)
    showToast(amount > 0 ? 'Aporte registrado' : 'Retiro registrado')
    setShowModal(false)
    loadData()
  }

  if (!goal) return <div className="px-4 lg:px-8 py-6 text-center text-surface-400">Cargando...</div>

  const pct = goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0
  const remaining = goal.target_amount - goal.current_amount
  const avgMonthly = contributions.length > 0 ? contributions.filter(c => c.amount > 0).reduce((s, c) => s + Number(c.amount), 0) / Math.max(1, contributions.length) : 0
  const monthsToGoal = avgMonthly > 0 ? Math.ceil(remaining / avgMonthly) : null

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-4">
      <button onClick={() => navigate('/app/savings')} className="flex items-center gap-2 text-surface-400 hover:text-surface-200 cursor-pointer">
        <ArrowLeft size={18} /> Metas
      </button>

      <div className="lg:grid lg:grid-cols-3 lg:gap-6">
        {/* Main goal card */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5 text-center space-y-3">
            <span className="text-4xl">{goal.icon}</span>
            <h1 className="text-lg font-bold text-surface-50">{goal.name}</h1>
            <p className="mono text-2xl" style={{ color: goal.color }}>{formatCurrency(goal.current_amount)}</p>
            <ProgressBar current={goal.current_amount} target={goal.target_amount} size="lg" />
            <div className="flex justify-between text-xs text-surface-400">
              <span>Meta: <span className="mono">{formatCurrency(goal.target_amount)}</span></span>
              <span>Falta: <span className="mono">{formatCurrency(remaining)}</span></span>
            </div>
            {monthsToGoal && <p className="text-xs text-surface-400">Al ritmo actual, alcanzas la meta en ~{monthsToGoal} meses</p>}
            {goal.is_completed && <div className="text-income text-sm font-semibold">Meta completada</div>}
          </div>

          <button onClick={() => setShowModal(true)} className="btn-secondary w-full cursor-pointer">
            <Plus size={16} className="inline mr-1" /> Registrar aporte/retiro
          </button>
        </div>

        {/* Contributions sidebar */}
        <div className="mt-4 lg:mt-0">
          {contributions.length > 0 && (
            <div className="card p-4 space-y-2">
              <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-2">Historial de aportes</h2>
              {contributions.map(c => (
                <div key={c.id} className="flex items-center justify-between py-2 border-b border-white/[0.06] last:border-0">
                  <div>
                    <p className="text-sm text-surface-200">{formatDate(c.date)}</p>
                    {c.notes && <p className="text-xs text-surface-400">{c.notes}</p>}
                  </div>
                  <span className={`mono text-sm ${Number(c.amount) > 0 ? 'text-income' : 'text-expense'}`}>
                    {Number(c.amount) > 0 ? '+' : ''}{formatCurrency(c.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Aporte / Retiro">
        <form onSubmit={handleContribution} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Monto (negativo para retiro)</label>
            <input type="number" inputMode="numeric" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="50000" className="input w-full mono" />
          </div>
          <AccountSelector accounts={accounts} selectedId={form.from_account_id} onChange={v => setForm(f => ({ ...f, from_account_id: v }))} label="Desde cuenta" />
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Nota (opcional)</label>
            <input type="text" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="input w-full" />
          </div>
          <button type="submit" className="btn-primary w-full cursor-pointer">Registrar</button>
        </form>
      </Modal>
    </div>
  )
}
