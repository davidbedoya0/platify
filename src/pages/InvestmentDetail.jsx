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

  if (!inv) return <div className="px-4 lg:px-8 py-6 text-center text-surface-400">Cargando...</div>

  const ret = Number(inv.current_value) - Number(inv.initial_amount)
  const retPct = Number(inv.initial_amount) > 0 ? (ret / Number(inv.initial_amount)) * 100 : 0

  const sim = calculateFutureValue({
    principal: Number(inv.current_value),
    monthlyContribution: 0,
    annualRate: Number(inv.expected_rate) || 0,
    months: simMonths,
  })

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-4">
      <button onClick={() => navigate('/app/investments')} className="flex items-center gap-2 text-surface-400 hover:text-surface-200 cursor-pointer">
        <ArrowLeft size={18} /> Inversiones
      </button>

      <div className="lg:grid lg:grid-cols-3 lg:gap-6">
        {/* Main info column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5 text-center space-y-2">
            <h1 className="text-lg font-bold text-surface-50">{inv.name}</h1>
            <p className="text-xs text-surface-400">{INVESTMENT_TYPES[inv.type]} {inv.institution ? `· ${inv.institution}` : ''}</p>
            <p className="mono text-2xl text-surface-100">{formatCurrency(inv.current_value)}</p>
            <p className={`mono text-sm ${ret >= 0 ? 'text-income' : 'text-expense'}`}>
              {ret >= 0 ? '+' : ''}{formatCurrency(ret)} ({formatPercent(retPct)})
            </p>
            <div className="grid grid-cols-2 gap-4 pt-3 text-xs text-center">
              <div>
                <p className="text-xs text-surface-400 font-medium">Capital invertido</p>
                <p className="mono text-surface-300">{formatCurrency(inv.initial_amount)}</p>
              </div>
              <div>
                <p className="text-xs text-surface-400 font-medium">Tasa esperada</p>
                <p className="mono text-surface-300">{inv.expected_rate ? `${inv.expected_rate}% anual` : '-'}</p>
              </div>
            </div>
          </div>

          {/* Projection */}
          {inv.expected_rate > 0 && (
            <div className="card p-4 space-y-3">
              <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider">Proyección</h2>
              <div className="flex items-center gap-2">
                <label className="text-xs text-surface-400">Horizonte:</label>
                <select value={simMonths} onChange={e => setSimMonths(Number(e.target.value))} className="input text-xs px-2 py-1">
                  <option value={6}>6 meses</option>
                  <option value={12}>1 año</option>
                  <option value={24}>2 años</option>
                  <option value={60}>5 años</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center text-xs">
                <div>
                  <p className="text-xs text-surface-400 font-medium">Valor futuro</p>
                  <p className="mono text-income">{formatCurrency(sim.finalValue)}</p>
                </div>
                <div>
                  <p className="text-xs text-surface-400 font-medium">Ganancia estimada</p>
                  <p className="mono text-income">{formatCurrency(sim.totalInterest)}</p>
                </div>
              </div>
            </div>
          )}

          <button onClick={() => setShowModal(true)} className="btn-secondary w-full cursor-pointer">
            <Plus size={16} className="inline mr-1" /> Registrar movimiento
          </button>
        </div>

        {/* Movements sidebar */}
        <div className="mt-4 lg:mt-0">
          {movements.length > 0 && (
            <div className="card p-4 space-y-2">
              <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-2">Movimientos</h2>
              {movements.map(m => (
                <div key={m.id} className="flex items-center justify-between py-2 border-b border-white/[0.06] last:border-0">
                  <div>
                    <p className="text-sm text-surface-200 capitalize">{m.type === 'deposit' ? 'Depósito' : m.type === 'withdrawal' ? 'Retiro' : 'Valuación'}</p>
                    <p className="text-xs text-surface-400">{m.date}{m.notes ? ` · ${m.notes}` : ''}</p>
                  </div>
                  <span className={`mono text-sm ${m.type === 'withdrawal' ? 'text-expense' : 'text-income'}`}>
                    {m.type === 'withdrawal' ? '-' : '+'}{formatCurrency(m.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Nuevo movimiento">
        <form onSubmit={handleMovement} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Tipo</label>
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="input w-full">
              <option value="deposit">Depósito</option>
              <option value="withdrawal">Retiro</option>
              <option value="valuation">Valuación</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">{form.type === 'valuation' ? 'Nuevo valor' : 'Monto'}</label>
            <input type="number" inputMode="numeric" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="input w-full mono" />
          </div>
          {form.type !== 'valuation' && <AccountSelector accounts={accounts} selectedId={form.account_id} onChange={v => setForm(f => ({ ...f, account_id: v }))} label="Cuenta" />}
          <button type="submit" className="btn-primary w-full cursor-pointer">Registrar</button>
        </form>
      </Modal>
    </div>
  )
}
