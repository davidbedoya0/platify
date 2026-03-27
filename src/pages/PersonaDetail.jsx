import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Phone, Mail, FileText, Plus } from 'lucide-react'
import Modal from '../components/Modal'
import AccountSelector from '../components/AccountSelector'
import CategoryPicker from '../components/CategoryPicker'
import TransactionItem from '../components/TransactionItem'
import { useToast } from '../components/Toast'
import { getPersona, getDebts, getTransactions, getAccounts, getCategories, createDebt, createTransaction, getOrCreateDebtCategory } from '../lib/supabase'
import { formatCurrency, formatDateLong, cn, today } from '../lib/utils'

export default function PersonaDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [persona, setPersona] = useState(null)
  const [debts, setDebts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [accounts, setAccounts] = useState([])
  const [categories, setCategories] = useState([])
  const [tab, setTab] = useState('resumen')
  const [showDebtModal, setShowDebtModal] = useState(false)
  const [showTxModal, setShowTxModal] = useState(false)
  const [debtForm, setDebtForm] = useState({ name: '', original_amount: '', direction: 'owed', category_id: '' })
  const [txForm, setTxForm] = useState({ amount: '', type: 'expense', category_id: null, account_id: '', description: '', date: today() })

  useEffect(() => { loadData() }, [id])

  async function loadData() {
    const [pRes, dRes, txRes, accRes, catRes] = await Promise.all([
      getPersona(id),
      getDebts(),
      getTransactions({ person_id: id, limit: 200 }),
      getAccounts(),
      getCategories(),
    ])
    setPersona(pRes.data)
    setDebts((dRes.data || []).filter(d => d.person_id === id))
    setTransactions(txRes.data || [])
    setAccounts(accRes.data || [])
    setCategories(catRes.data || [])
  }

  if (!persona) return <div className="px-4 py-6 text-center text-surface-500">Cargando...</div>

  // Calcular saldo neto
  const activeDebts = debts.filter(d => d.is_active)
  let netBalance = 0
  activeDebts.forEach(d => {
    if (d.direction === 'receivable') netBalance += Number(d.current_balance)
    else if (d.direction === 'owed') netBalance -= Number(d.current_balance)
  })

  // Stats
  const totalHistorico = debts.reduce((s, d) => s + Number(d.original_amount), 0)
  const totalPagado = debts.reduce((s, d) => s + (Number(d.original_amount) - Number(d.current_balance)), 0)
  const txIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const txExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

  async function handleCreateDebt(e) {
    e.preventDefault()
    if (!debtForm.name.trim() || !debtForm.original_amount) return
    const amount = Number(debtForm.original_amount)
    const categoryId = debtForm.category_id || await getOrCreateDebtCategory()

    await createDebt({
      name: debtForm.name.trim(),
      original_amount: amount,
      current_balance: amount,
      interest_rate: 0,
      min_payment: 0,
      direction: debtForm.direction,
      creditor: persona.name,
      person_id: id,
      is_active: true,
      start_date: today(),
      category_id: categoryId,
    })
    showToast('Deuda creada')
    setShowDebtModal(false)
    setDebtForm({ name: '', original_amount: '', direction: 'owed', category_id: '' })
    loadData()
  }

  async function handleCreateTx(e) {
    e.preventDefault()
    if (!txForm.amount || Number(txForm.amount) <= 0) return
    await createTransaction({
      amount: Number(txForm.amount),
      type: txForm.type,
      category_id: txForm.category_id || null,
      account_id: txForm.account_id || null,
      person_id: id,
      description: txForm.description || `${txForm.type === 'expense' ? 'Pago a' : 'Recibido de'} ${persona.name}`,
      date: txForm.date,
    })
    showToast('Transaccion registrada')
    setShowTxModal(false)
    setTxForm({ amount: '', type: 'expense', category_id: null, account_id: '', description: '', date: today() })
    loadData()
  }

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-4">
      <button onClick={() => navigate('/app/personas')} className="flex items-center gap-2 text-surface-400 hover:text-surface-200 cursor-pointer">
        <ArrowLeft size={18} /> Personas
      </button>

      {/* Header */}
      <div className="card p-5">
        <div className="flex items-center gap-4 mb-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0"
            style={{ backgroundColor: (persona.color || '#6366f1') + '20' }}
          >
            {persona.icon || '👤'}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold truncate">{persona.name}</h1>
            <div className="flex flex-wrap gap-3 mt-1">
              {persona.phone && (
                <span className="flex items-center gap-1 text-xs text-surface-500">
                  <Phone size={12} /> {persona.phone}
                </span>
              )}
              {persona.email && (
                <span className="flex items-center gap-1 text-xs text-surface-500">
                  <Mail size={12} /> {persona.email}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Saldo neto */}
        <div className="text-center p-3 rounded-xl bg-surface-800/50">
          <p className="text-xs text-surface-400 font-medium mb-1">Saldo neto</p>
          {netBalance !== 0 ? (
            <>
              <p className={cn('mono text-xl', netBalance > 0 ? 'text-income' : 'text-expense')}>
                {formatCurrency(Math.abs(netBalance))}
              </p>
              <p className="text-[10px] text-surface-500 mt-0.5">
                {netBalance > 0 ? 'Te debe' : 'Le debes'}
              </p>
            </>
          ) : (
            <p className="mono text-xl text-surface-400">Saldado</p>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-800 rounded-xl p-1">
        {['resumen', 'deudas', 'historial'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={cn('flex-1 py-2 text-xs sm:text-sm rounded-lg capitalize cursor-pointer', tab === t ? 'bg-surface-700 text-surface-100 font-semibold' : 'text-surface-500')}>
            {t}
          </button>
        ))}
      </div>

      {/* Tab Resumen */}
      {tab === 'resumen' && (
        <div className="space-y-3">
          <div className="card p-4 space-y-3">
            <p className="text-xs font-medium text-surface-400 uppercase tracking-wider">Estadisticas</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-800/50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-surface-500">Total historico</p>
                <p className="mono text-sm text-surface-200">{formatCurrency(totalHistorico)}</p>
              </div>
              <div className="bg-surface-800/50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-surface-500">Total pagado</p>
                <p className="mono text-sm text-income">{formatCurrency(totalPagado)}</p>
              </div>
              <div className="bg-surface-800/50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-surface-500">Deudas activas</p>
                <p className="mono text-sm text-surface-200">{activeDebts.length}</p>
              </div>
              <div className="bg-surface-800/50 rounded-xl p-3 text-center">
                <p className="text-[10px] text-surface-500">Transacciones</p>
                <p className="mono text-sm text-surface-200">{transactions.length}</p>
              </div>
            </div>
          </div>

          {transactions.length > 0 && (
            <div className="card p-4 space-y-2">
              <p className="text-xs font-medium text-surface-400 uppercase tracking-wider">Impacto en cuentas</p>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-surface-800/50 rounded-xl p-2">
                  <p className="text-[10px] text-surface-500">Recibido</p>
                  <p className="mono text-sm text-income">{formatCurrency(txIncome)}</p>
                </div>
                <div className="bg-surface-800/50 rounded-xl p-2">
                  <p className="text-[10px] text-surface-500">Pagado</p>
                  <p className="mono text-sm text-expense">{formatCurrency(txExpense)}</p>
                </div>
              </div>
            </div>
          )}

          {persona.notes && (
            <div className="card p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText size={14} className="text-surface-500" />
                <p className="text-xs font-medium text-surface-400 uppercase tracking-wider">Notas</p>
              </div>
              <p className="text-sm text-surface-300">{persona.notes}</p>
            </div>
          )}
        </div>
      )}

      {/* Tab Deudas */}
      {tab === 'deudas' && (
        <div className="space-y-3">
          <button onClick={() => setShowDebtModal(true)} className="btn-secondary w-full cursor-pointer">
            <Plus size={16} className="inline mr-1" /> Nueva deuda
          </button>

          {debts.length > 0 ? debts.map(debt => {
            const pctPaid = debt.original_amount > 0 ? ((debt.original_amount - debt.current_balance) / debt.original_amount) * 100 : 0
            return (
              <button key={debt.id} onClick={() => navigate(`/app/debts/${debt.id}`)} className="w-full card p-4 text-left cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-surface-100 truncate">{debt.name}</p>
                    <p className="text-xs text-surface-500">{debt.direction === 'owed' ? 'Le debo' : 'Me debe'}</p>
                  </div>
                  <span className={cn('mono text-sm shrink-0', debt.direction === 'owed' ? 'text-expense' : 'text-income')}>
                    {formatCurrency(debt.current_balance)}
                  </span>
                </div>
                <div className="h-1.5 bg-surface-800/50 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full" style={{ width: `${pctPaid}%` }} />
                </div>
                <div className="flex justify-between mt-1">
                  <p className="text-[10px] text-surface-500">{Math.round(pctPaid)}% pagado</p>
                  {!debt.is_active && <span className="text-[10px] text-surface-600">Inactiva</span>}
                </div>
              </button>
            )
          }) : (
            <div className="card p-6 text-center">
              <p className="text-sm text-surface-500">No hay deudas con esta persona</p>
            </div>
          )}
        </div>
      )}

      {/* Tab Historial */}
      {tab === 'historial' && (
        <div className="space-y-3">
          <button onClick={() => setShowTxModal(true)} className="btn-secondary w-full cursor-pointer">
            <Plus size={16} className="inline mr-1" /> Registrar transaccion
          </button>

          {transactions.length > 0 ? (
            <div className="card divide-y divide-white/[0.06]">
              {transactions.map(tx => (
                <TransactionItem key={tx.id} transaction={tx} onClick={() => navigate('/app/history')} />
              ))}
            </div>
          ) : (
            <div className="card p-6 text-center">
              <p className="text-sm text-surface-500">No hay transacciones con esta persona</p>
              <p className="text-xs text-surface-600 mt-1">Las transacciones vinculadas a esta persona apareceran aqui</p>
            </div>
          )}
        </div>
      )}

      {/* Modal nueva deuda */}
      <Modal isOpen={showDebtModal} onClose={() => setShowDebtModal(false)} title={`Nueva deuda con ${persona.name}`}>
        <form onSubmit={handleCreateDebt} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Nombre</label>
            <input type="text" value={debtForm.name} onChange={e => setDebtForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Prestamo marzo" className="input" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Monto</label>
            <input type="number" inputMode="numeric" value={debtForm.original_amount} onChange={e => setDebtForm(f => ({ ...f, original_amount: e.target.value }))} className="input mono" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Direccion</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDebtForm(f => ({ ...f, direction: 'owed' }))} className={cn('flex-1 py-2 text-sm rounded-lg border cursor-pointer', debtForm.direction === 'owed' ? 'border-expense text-expense bg-expense/10' : 'border-white/[0.06] text-surface-400')}>Yo debo</button>
              <button type="button" onClick={() => setDebtForm(f => ({ ...f, direction: 'receivable' }))} className={cn('flex-1 py-2 text-sm rounded-lg border cursor-pointer', debtForm.direction === 'receivable' ? 'border-income text-income bg-income/10' : 'border-white/[0.06] text-surface-400')}>Me debe</button>
            </div>
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-2">Categoria (opcional)</label>
            <p className="text-xs text-surface-600 mb-2">Si no seleccionas, se usara "Deuda"</p>
            <CategoryPicker categories={categories} selectedId={debtForm.category_id} onSelect={catId => setDebtForm(f => ({ ...f, category_id: catId }))} type="expense" />
          </div>
          <button type="submit" className="btn-primary w-full cursor-pointer">Crear deuda</button>
        </form>
      </Modal>

      {/* Modal nueva transaccion */}
      <Modal isOpen={showTxModal} onClose={() => setShowTxModal(false)} title={`Transaccion con ${persona.name}`}>
        <form onSubmit={handleCreateTx} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Tipo</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setTxForm(f => ({ ...f, type: 'expense' }))} className={cn('flex-1 py-2 text-sm rounded-lg border cursor-pointer', txForm.type === 'expense' ? 'border-expense text-expense bg-expense/10' : 'border-white/[0.06] text-surface-400')}>Gasto</button>
              <button type="button" onClick={() => setTxForm(f => ({ ...f, type: 'income' }))} className={cn('flex-1 py-2 text-sm rounded-lg border cursor-pointer', txForm.type === 'income' ? 'border-income text-income bg-income/10' : 'border-white/[0.06] text-surface-400')}>Ingreso</button>
            </div>
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Monto</label>
            <input type="number" inputMode="numeric" value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" className="input mono" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-2">Categoria</label>
            <CategoryPicker categories={categories} selectedId={txForm.category_id} onSelect={catId => setTxForm(f => ({ ...f, category_id: catId }))} type={txForm.type} />
          </div>
          <AccountSelector accounts={accounts} selectedId={txForm.account_id} onChange={v => setTxForm(f => ({ ...f, account_id: v }))} label="Cuenta" />
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Descripcion (opcional)</label>
            <input type="text" value={txForm.description} onChange={e => setTxForm(f => ({ ...f, description: e.target.value }))} placeholder={`Pago a ${persona.name}`} className="input" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Fecha</label>
            <input type="date" value={txForm.date} onChange={e => setTxForm(f => ({ ...f, date: e.target.value }))} className="input" />
          </div>
          <button type="submit" className="btn-primary w-full cursor-pointer">Registrar</button>
        </form>
      </Modal>
    </div>
  )
}
