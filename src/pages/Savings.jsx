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
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-surface-400 hover:text-surface-200 lg:hidden cursor-pointer"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold text-surface-50 flex-1">Metas de ahorro</h1>
        <button onClick={() => setShowModal(true)} className="p-2 bg-brand-500 rounded-xl text-surface-900 cursor-pointer"><Plus size={20} /></button>
      </div>

      {goals.length > 0 ? (
        <div className="space-y-3 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-4 lg:space-y-0">
          {active.map(g => {
            const pct = g.target_amount > 0 ? (g.current_amount / g.target_amount) * 100 : 0
            return (
              <button key={g.id} onClick={() => navigate(`/app/savings/${g.id}`)} className="w-full card p-4 text-left space-y-2 cursor-pointer">
                <div className="flex items-center justify-between">
                  <span className="text-lg">{g.icon} <span className="text-sm font-medium text-surface-100">{g.name}</span></span>
                  <span className="text-xs text-surface-400 mono">{formatPercent(Math.round(pct))}</span>
                </div>
                <ProgressBar current={g.current_amount} target={g.target_amount} size="md" />
                <div className="flex justify-between text-xs text-surface-400">
                  <span className="mono">{formatCurrency(g.current_amount)}</span>
                  <span className="mono">{formatCurrency(g.target_amount)}</span>
                </div>
              </button>
            )
          })}
          {completed.length > 0 && (
            <div className="lg:col-span-full">
              <h3 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-2">Completadas</h3>
              <div className="space-y-2 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-3 lg:space-y-0">
                {completed.map(g => (
                  <button key={g.id} onClick={() => navigate(`/app/savings/${g.id}`)} className="w-full card p-4 text-left flex items-center gap-3 opacity-60 cursor-pointer">
                    <span className="text-lg">{g.icon}</span>
                    <span className="text-sm text-surface-300">{g.name}</span>
                    <span className="mono text-sm text-income ml-auto">{formatCurrency(g.target_amount)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <EmptyState icon={Target} title="Sin metas" description="Crea tu primera meta de ahorro" actionLabel="Crear meta" onAction={() => setShowModal(true)} />
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Nueva meta">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Nombre</label>
            <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Viaje, Fondo de emergencia..." className="input w-full" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Monto meta</label>
            <input type="number" inputMode="numeric" value={form.target_amount} onChange={e => setForm(f => ({ ...f, target_amount: e.target.value }))} placeholder="0" className="input w-full mono" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Fecha meta (opcional)</label>
            <input type="date" value={form.target_date} onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))} className="input w-full" />
          </div>
          <AccountSelector accounts={accounts} selectedId={form.account_id} onChange={v => setForm(f => ({ ...f, account_id: v }))} label="Cuenta asociada" />
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-2">Ícono</label>
            <div className="flex flex-wrap gap-2">{icons.map(i => (
              <button key={i} type="button" onClick={() => setForm(f => ({ ...f, icon: i }))} className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg cursor-pointer ${form.icon === i ? 'bg-brand-500/20 ring-1 ring-brand-500' : 'bg-surface-800'}`}>{i}</button>
            ))}</div>
          </div>
          <button type="submit" className="btn-primary w-full cursor-pointer">Crear meta</button>
        </form>
      </Modal>
    </div>
  )
}
