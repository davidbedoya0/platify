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

  if (!goal) return <div className="px-4 py-6 text-center text-dark-500">Cargando...</div>

  const pct = goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0
  const remaining = goal.target_amount - goal.current_amount
  const avgMonthly = contributions.length > 0 ? contributions.filter(c => c.amount > 0).reduce((s, c) => s + Number(c.amount), 0) / Math.max(1, contributions.length) : 0
  const monthsToGoal = avgMonthly > 0 ? Math.ceil(remaining / avgMonthly) : null

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-3xl mx-auto space-y-4">
      <button onClick={() => navigate('/savings')} className="flex items-center gap-2 text-dark-400 hover:text-dark-200">
        <ArrowLeft size={18} /> Metas
      </button>

      <div className="glass-card p-5 text-center space-y-3">
        <span className="text-4xl">{goal.icon}</span>
        <h1 className="text-lg font-bold">{goal.name}</h1>
        <p className="mono text-2xl" style={{ color: goal.color }}>{formatCurrency(goal.current_amount)}</p>
        <ProgressBar current={goal.current_amount} target={goal.target_amount} size="lg" />
        <div className="flex justify-between text-xs text-dark-500">
          <span>Meta: {formatCurrency(goal.target_amount)}</span>
          <span>Falta: {formatCurrency(remaining)}</span>
        </div>
        {monthsToGoal && <p className="text-xs text-dark-400">Al ritmo actual, alcanzas la meta en ~{monthsToGoal} meses</p>}
        {goal.is_completed && <div className="text-emerald text-sm font-semibold">Meta completada</div>}
      </div>

      <button onClick={() => setShowModal(true)} className="w-full py-2.5 text-sm text-plat-500 border border-plat-500/30 rounded-xl hover:bg-plat-500/10">
        <Plus size={16} className="inline mr-1" /> Registrar aporte/retiro
      </button>

      {contributions.length > 0 && (
        <div className="glass-card p-4 space-y-2">
          <h2 className="text-sm font-semibold text-dark-300 mb-2">Historial de aportes</h2>
          {contributions.map(c => (
            <div key={c.id} className="flex items-center justify-between py-2 border-b border-dark-700/30 last:border-0">
              <div>
                <p className="text-sm text-dark-200">{formatDate(c.date)}</p>
                {c.notes && <p className="text-xs text-dark-500">{c.notes}</p>}
              </div>
              <span className={`mono text-sm ${Number(c.amount) > 0 ? 'text-emerald' : 'text-danger'}`}>
                {Number(c.amount) > 0 ? '+' : ''}{formatCurrency(c.amount)}
              </span>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Aporte / Retiro">
        <form onSubmit={handleContribution} className="space-y-4">
          <div><label className="block text-sm text-dark-400 mb-1.5">Monto (negativo para retiro)</label><input type="number" inputMode="numeric" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="50000" className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <AccountSelector accounts={accounts} selectedId={form.from_account_id} onChange={v => setForm(f => ({ ...f, from_account_id: v }))} label="Desde cuenta" />
          <div><label className="block text-sm text-dark-400 mb-1.5">Nota (opcional)</label><input type="text" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl">Registrar</button>
        </form>
      </Modal>
    </div>
  )
}
