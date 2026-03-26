import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Target, ArrowLeft } from 'lucide-react'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import AccountSelector from '../components/AccountSelector'
import ProgressBar from '../components/ProgressBar'
import { useToast } from '../components/Toast'
import { getSavingsGoals, createSavingsGoal, getAccounts } from '../lib/supabase'
import { formatCurrency, formatPercent } from '../lib/utils'

export default function Savings() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [goals, setGoals] = useState([])
  const [accounts, setAccounts] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', target_amount: '', target_date: '', account_id: '', icon: '🎯', color: '#22c55e' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const [gRes, aRes] = await Promise.all([getSavingsGoals(), getAccounts()])
    setGoals(gRes.data || [])
    setAccounts(aRes.data || [])
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim() || !form.target_amount) return
    await createSavingsGoal({
      name: form.name.trim(),
      target_amount: Number(form.target_amount),
      target_date: form.target_date || null,
      account_id: form.account_id || null,
      icon: form.icon,
      color: form.color,
    })
    showToast('Meta creada')
    setShowModal(false)
    loadData()
  }

  const active = goals.filter(g => !g.is_completed)
  const completed = goals.filter(g => g.is_completed)

  const icons = ['🎯', '🏠', '✈️', '🚗', '💻', '📚', '💊', '🎓', '👶', '💍', '🏖️', '🎮']

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/more')} className="text-dark-400 hover:text-dark-200 lg:hidden"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold flex-1">Metas de ahorro</h1>
        <button onClick={() => setShowModal(true)} className="p-2 bg-plat-500 rounded-xl text-dark-900"><Plus size={20} /></button>
      </div>

      {goals.length > 0 ? (
        <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {active.map(g => {
            const pct = g.target_amount > 0 ? (g.current_amount / g.target_amount) * 100 : 0
            return (
              <button key={g.id} onClick={() => navigate(`/savings/${g.id}`)} className="w-full glass-card p-4 text-left space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-lg">{g.icon} <span className="text-sm font-medium text-dark-100">{g.name}</span></span>
                  <span className="text-xs text-dark-500">{formatPercent(Math.round(pct))}</span>
                </div>
                <ProgressBar current={g.current_amount} target={g.target_amount} size="md" />
                <div className="flex justify-between text-xs text-dark-500">
                  <span className="mono">{formatCurrency(g.current_amount)}</span>
                  <span className="mono">{formatCurrency(g.target_amount)}</span>
                </div>
              </button>
            )
          })}
          {completed.length > 0 && (
            <div>
              <h3 className="text-xs text-dark-500 uppercase mb-2">Completadas</h3>
              {completed.map(g => (
                <button key={g.id} onClick={() => navigate(`/savings/${g.id}`)} className="w-full glass-card p-4 text-left flex items-center gap-3 opacity-60 mb-2">
                  <span className="text-lg">{g.icon}</span>
                  <span className="text-sm text-dark-300">{g.name}</span>
                  <span className="mono text-sm text-emerald ml-auto">{formatCurrency(g.target_amount)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <EmptyState icon={Target} title="Sin metas" description="Crea tu primera meta de ahorro" actionLabel="Crear meta" onAction={() => setShowModal(true)} />
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Nueva meta">
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className="block text-sm text-dark-400 mb-1.5">Nombre</label><input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Viaje, Fondo de emergencia..." className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div><label className="block text-sm text-dark-400 mb-1.5">Monto meta</label><input type="number" inputMode="numeric" value={form.target_amount} onChange={e => setForm(f => ({ ...f, target_amount: e.target.value }))} placeholder="0" className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div><label className="block text-sm text-dark-400 mb-1.5">Fecha meta (opcional)</label><input type="date" value={form.target_date} onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <AccountSelector accounts={accounts} selectedId={form.account_id} onChange={v => setForm(f => ({ ...f, account_id: v }))} label="Cuenta asociada" />
          <div>
            <label className="block text-sm text-dark-400 mb-2">Ícono</label>
            <div className="flex flex-wrap gap-2">{icons.map(i => (
              <button key={i} type="button" onClick={() => setForm(f => ({ ...f, icon: i }))} className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${form.icon === i ? 'bg-plat-500/20 ring-1 ring-plat-500' : 'bg-dark-800'}`}>{i}</button>
            ))}</div>
          </div>
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl">Crear meta</button>
        </form>
      </Modal>
    </div>
  )
}
