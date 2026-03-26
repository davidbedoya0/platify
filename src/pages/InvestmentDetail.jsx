import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus } from 'lucide-react'
import Modal from '../components/Modal'
import AccountSelector from '../components/AccountSelector'
import { useToast } from '../components/Toast'
import { getInvestment, updateInvestment, getInvestmentMovements, createInvestmentMovement, getAccounts } from '../lib/supabase'
import { calculateFutureValue } from '../lib/amortization'
import { formatCurrency, formatPercent, INVESTMENT_TYPES, today } from '../lib/utils'

export default function InvestmentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [inv, setInv] = useState(null)
  const [movements, setMovements] = useState([])
  const [accounts, setAccounts] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ type: 'deposit', amount: '', account_id: '', notes: '' })
  const [simMonths, setSimMonths] = useState(12)

  useEffect(() => { loadData() }, [id])

  async function loadData() {
    const [iRes, mRes, aRes] = await Promise.all([getInvestment(id), getInvestmentMovements(id), getAccounts()])
    setInv(iRes.data)
    setMovements(mRes.data || [])
    setAccounts(aRes.data || [])
  }

  async function handleMovement(e) {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!amount) return
    await createInvestmentMovement({ investment_id: id, type: form.type, amount, account_id: form.account_id || null, date: today(), notes: form.notes || null })

    if (form.type === 'valuation') {
      await updateInvestment(id, { current_value: amount })
    } else if (form.type === 'deposit') {
      await updateInvestment(id, { current_value: Number(inv.current_value) + amount })
    } else {
      await updateInvestment(id, { current_value: Number(inv.current_value) - amount })
    }

    showToast('Movimiento registrado')
    setShowModal(false)
    loadData()
  }

  if (!inv) return <div className="px-4 py-6 text-center text-dark-500">Cargando...</div>

  const ret = Number(inv.current_value) - Number(inv.initial_amount)
  const retPct = Number(inv.initial_amount) > 0 ? (ret / Number(inv.initial_amount)) * 100 : 0

  const sim = calculateFutureValue({
    principal: Number(inv.current_value),
    monthlyContribution: 0,
    annualRate: Number(inv.expected_rate) || 0,
    months: simMonths,
  })

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-3xl mx-auto space-y-4">
      <button onClick={() => navigate('/investments')} className="flex items-center gap-2 text-dark-400 hover:text-dark-200">
        <ArrowLeft size={18} /> Inversiones
      </button>

      <div className="glass-card p-5 text-center space-y-2">
        <h1 className="text-lg font-bold">{inv.name}</h1>
        <p className="text-xs text-dark-500">{INVESTMENT_TYPES[inv.type]} {inv.institution ? `· ${inv.institution}` : ''}</p>
        <p className="mono text-2xl text-dark-100">{formatCurrency(inv.current_value)}</p>
        <p className={`mono text-sm ${ret >= 0 ? 'text-emerald' : 'text-danger'}`}>
          {ret >= 0 ? '+' : ''}{formatCurrency(ret)} ({formatPercent(retPct)})
        </p>
        <div className="grid grid-cols-2 gap-4 pt-3 text-xs text-center">
          <div><p className="text-dark-500">Capital invertido</p><p className="mono text-dark-300">{formatCurrency(inv.initial_amount)}</p></div>
          <div><p className="text-dark-500">Tasa esperada</p><p className="mono text-dark-300">{inv.expected_rate ? `${inv.expected_rate}% anual` : '-'}</p></div>
        </div>
      </div>

      {/* Simulación */}
      {inv.expected_rate > 0 && (
        <div className="glass-card p-4 space-y-3">
          <h2 className="text-sm font-semibold text-dark-300">Proyección</h2>
          <div className="flex items-center gap-2">
            <label className="text-xs text-dark-500">Horizonte:</label>
            <select value={simMonths} onChange={e => setSimMonths(Number(e.target.value))} className="bg-dark-900 border border-dark-700 rounded-lg px-2 py-1 text-xs text-dark-100">
              <option value={6}>6 meses</option>
              <option value={12}>1 año</option>
              <option value={24}>2 años</option>
              <option value={60}>5 años</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center text-xs">
            <div><p className="text-dark-500">Valor futuro</p><p className="mono text-emerald">{formatCurrency(sim.finalValue)}</p></div>
            <div><p className="text-dark-500">Ganancia estimada</p><p className="mono text-emerald">{formatCurrency(sim.totalInterest)}</p></div>
          </div>
        </div>
      )}

      <button onClick={() => setShowModal(true)} className="w-full py-2.5 text-sm text-plat-500 border border-plat-500/30 rounded-xl hover:bg-plat-500/10">
        <Plus size={16} className="inline mr-1" /> Registrar movimiento
      </button>

      {movements.length > 0 && (
        <div className="glass-card p-4 space-y-2">
          <h2 className="text-sm font-semibold text-dark-300 mb-2">Movimientos</h2>
          {movements.map(m => (
            <div key={m.id} className="flex items-center justify-between py-2 border-b border-dark-700/30 last:border-0">
              <div>
                <p className="text-sm text-dark-200 capitalize">{m.type === 'deposit' ? 'Depósito' : m.type === 'withdrawal' ? 'Retiro' : 'Valuación'}</p>
                <p className="text-xs text-dark-500">{m.date}{m.notes ? ` · ${m.notes}` : ''}</p>
              </div>
              <span className={`mono text-sm ${m.type === 'withdrawal' ? 'text-danger' : 'text-emerald'}`}>
                {m.type === 'withdrawal' ? '-' : '+'}{formatCurrency(m.amount)}
              </span>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Nuevo movimiento">
        <form onSubmit={handleMovement} className="space-y-4">
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Tipo</label>
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500">
              <option value="deposit">Depósito</option>
              <option value="withdrawal">Retiro</option>
              <option value="valuation">Valuación</option>
            </select>
          </div>
          <div><label className="block text-sm text-dark-400 mb-1.5">{form.type === 'valuation' ? 'Nuevo valor' : 'Monto'}</label><input type="number" inputMode="numeric" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          {form.type !== 'valuation' && <AccountSelector accounts={accounts} selectedId={form.account_id} onChange={v => setForm(f => ({ ...f, account_id: v }))} label="Cuenta" />}
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl">Registrar</button>
        </form>
      </Modal>
    </div>
  )
}
