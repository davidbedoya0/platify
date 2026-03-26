import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, TrendingUp, ArrowLeft } from 'lucide-react'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { getInvestments, createInvestment } from '../lib/supabase'
import { formatCurrency, formatPercent, INVESTMENT_TYPES, today } from '../lib/utils'

export default function Investments() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [investments, setInvestments] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', type: 'fund', initial_amount: '', current_value: '', expected_rate: '', institution: '', start_date: today(), maturity_date: '' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const { data } = await getInvestments()
    setInvestments(data || [])
  }

  const totalValue = investments.filter(i => i.is_active).reduce((s, i) => s + Number(i.current_value), 0)
  const totalInvested = investments.filter(i => i.is_active).reduce((s, i) => s + Number(i.initial_amount), 0)
  const totalReturn = totalValue - totalInvested
  const returnPct = totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    await createInvestment({
      name: form.name.trim(),
      type: form.type,
      initial_amount: Number(form.initial_amount) || 0,
      current_value: Number(form.current_value) || Number(form.initial_amount) || 0,
      expected_rate: Number(form.expected_rate) || null,
      institution: form.institution || null,
      start_date: form.start_date || null,
      maturity_date: form.maturity_date || null,
    })
    showToast('Inversión creada')
    setShowModal(false)
    loadData()
  }

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/more')} className="text-dark-400 hover:text-dark-200 lg:hidden"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold flex-1">Inversiones</h1>
        <button onClick={() => setShowModal(true)} className="p-2 bg-plat-500 rounded-xl text-dark-900"><Plus size={20} /></button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-dark-500">Valor actual</p>
          <p className="mono text-lg text-dark-100">{formatCurrency(totalValue)}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-dark-500">Rendimiento</p>
          <p className={`mono text-lg ${totalReturn >= 0 ? 'text-emerald' : 'text-danger'}`}>
            {totalReturn >= 0 ? '+' : ''}{formatCurrency(totalReturn)} ({formatPercent(returnPct)})
          </p>
        </div>
      </div>

      {investments.length > 0 ? (
        <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {investments.map(inv => {
            const ret = Number(inv.current_value) - Number(inv.initial_amount)
            const retPct = Number(inv.initial_amount) > 0 ? (ret / Number(inv.initial_amount)) * 100 : 0
            return (
              <button key={inv.id} onClick={() => navigate(`/investments/${inv.id}`)} className="w-full glass-card p-4 text-left">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <p className="text-sm font-medium text-dark-100">{inv.name}</p>
                    <p className="text-xs text-dark-500">{INVESTMENT_TYPES[inv.type]} {inv.institution ? `· ${inv.institution}` : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="mono text-sm text-dark-100">{formatCurrency(inv.current_value)}</p>
                    <p className={`mono text-xs ${ret >= 0 ? 'text-emerald' : 'text-danger'}`}>
                      {ret >= 0 ? '+' : ''}{formatPercent(retPct)}
                    </p>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={TrendingUp} title="Sin inversiones" description="Registra y sigue tus inversiones" actionLabel="Agregar inversión" onAction={() => setShowModal(true)} />
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Nueva inversión">
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className="block text-sm text-dark-400 mb-1.5">Nombre</label><input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: CDT Bancolombia" className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Tipo</label>
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500">
              {Object.entries(INVESTMENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm text-dark-400 mb-1.5">Capital inicial</label><input type="number" inputMode="numeric" value={form.initial_amount} onChange={e => setForm(f => ({ ...f, initial_amount: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
            <div><label className="block text-sm text-dark-400 mb-1.5">Valor actual</label><input type="number" inputMode="numeric" value={form.current_value} onChange={e => setForm(f => ({ ...f, current_value: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm text-dark-400 mb-1.5">Tasa esperada %</label><input type="number" step="0.1" value={form.expected_rate} onChange={e => setForm(f => ({ ...f, expected_rate: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
            <div><label className="block text-sm text-dark-400 mb-1.5">Institución</label><input type="text" value={form.institution} onChange={e => setForm(f => ({ ...f, institution: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm text-dark-400 mb-1.5">Inicio</label><input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-3 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
            <div><label className="block text-sm text-dark-400 mb-1.5">Vencimiento</label><input type="date" value={form.maturity_date} onChange={e => setForm(f => ({ ...f, maturity_date: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-3 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          </div>
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl">Crear inversión</button>
        </form>
      </Modal>
    </div>
  )
}
