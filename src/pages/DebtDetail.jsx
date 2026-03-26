import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Pencil } from 'lucide-react'
import Modal from '../components/Modal'
import AmortizationTable from '../components/AmortizationTable'
import AccountSelector from '../components/AccountSelector'
import TransactionItem from '../components/TransactionItem'
import { useToast } from '../components/Toast'
import { getDebt, updateDebt, getDebtPlans, createDebtPlan, getDebtPayments, createDebtPayment, updateDebtPayment, deleteDebtPayment, getAccounts, createTransaction, updateTransaction, getTransactions, deleteTransaction } from '../lib/supabase'
import { calculateAmortization } from '../lib/amortization'
import { formatCurrency, formatDateLong, getTransactionSign, getTransactionColor, DEBT_STRATEGIES, cn, today } from '../lib/utils'

export default function DebtDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [debt, setDebt] = useState(null)
  const [plans, setPlans] = useState([])
  const [payments, setPayments] = useState([])
  const [accounts, setAccounts] = useState([])
  const [linkedTx, setLinkedTx] = useState([])
  const [tab, setTab] = useState('resumen')
  const [showPlanModal, setShowPlanModal] = useState(false)
  const [showPayModal, setShowPayModal] = useState(false)
  const [selectedTx, setSelectedTx] = useState(null)
  const [planForm, setPlanForm] = useState({ name: '', strategy: 'fixed_payment', monthly_payment: '', target_months: '' })
  const [payForm, setPayForm] = useState({ amount: '', principal: '', interest: '', account_id: '', date: today() })
  const [selectedPayment, setSelectedPayment] = useState(null)
  const [editPayMode, setEditPayMode] = useState(false)
  const [editPayForm, setEditPayForm] = useState(null)

  useEffect(() => { loadData() }, [id])

  async function loadData() {
    const [dRes, plRes, pmRes, accRes, txRes] = await Promise.all([
      getDebt(id),
      getDebtPlans(id),
      getDebtPayments(id),
      getAccounts(),
      getTransactions({ debt_id: id, limit: 100 }),
    ])
    setDebt(dRes.data)
    setPlans(plRes.data || [])
    setPayments(pmRes.data || [])
    setAccounts(accRes.data || [])
    setLinkedTx(txRes.data || [])
  }

  async function handleCreatePlan(e) {
    e.preventDefault()
    await createDebtPlan({
      debt_id: id,
      name: planForm.name.trim(),
      strategy: planForm.strategy,
      monthly_payment: planForm.strategy === 'fixed_payment' ? Number(planForm.monthly_payment) : null,
      target_months: planForm.strategy === 'fixed_term' ? Number(planForm.target_months) : null,
    })
    showToast('Plan creado')
    setShowPlanModal(false)
    loadData()
  }

  async function handlePay(e) {
    e.preventDefault()
    const amount = Number(payForm.amount)
    if (!amount) return
    await createDebtPayment({
      debt_id: id,
      amount,
      principal: Number(payForm.principal) || 0,
      interest: Number(payForm.interest) || 0,
      account_id: payForm.account_id || null,
      date: payForm.date,
    })
    // Actualizar saldo de la deuda
    const newBalance = Math.max(0, Number(debt.current_balance) - (Number(payForm.principal) || amount))
    await updateDebt(id, { current_balance: newBalance })

    // Crear transacción automática vinculada a la deuda
    if (payForm.account_id) {
      const isOwed = debt.direction === 'owed'
      await createTransaction({
        type: isOwed ? 'expense' : 'income',
        amount,
        account_id: payForm.account_id,
        debt_id: id,
        category_id: debt.category_id || null,
        description: isOwed
          ? `Pago deuda: ${debt.name}`
          : `Cobro deuda: ${debt.name}`,
        date: payForm.date,
      })
    }

    showToast('Pago registrado')
    setShowPayModal(false)
    setPayForm({ amount: '', principal: '', interest: '', account_id: '', date: today() })
    loadData()
  }

  async function handleDeleteTx(txId) {
    await deleteTransaction(txId)
    setSelectedTx(null)
    showToast('Movimiento eliminado')
    loadData()
  }

  function openPayEdit(payment) {
    setEditPayForm({
      amount: String(payment.amount),
      principal: String(payment.principal || 0),
      interest: String(payment.interest || 0),
      account_id: payment.account_id || '',
      date: payment.date,
    })
    setEditPayMode(true)
  }

  function closePayModal() {
    setSelectedPayment(null)
    setEditPayMode(false)
    setEditPayForm(null)
  }

  async function handleDeletePayment(payment) {
    // Restaurar balance de la deuda
    const principal = Number(payment.principal) || Number(payment.amount)
    const newBalance = Number(debt.current_balance) + principal
    await deleteDebtPayment(payment.id)
    await updateDebt(id, { current_balance: newBalance })

    // Buscar y eliminar transacción asociada
    const matchedTx = linkedTx.find(t =>
      Number(t.amount) === Number(payment.amount) && t.date === payment.date
    )
    if (matchedTx) {
      await deleteTransaction(matchedTx.id)
    }

    closePayModal()
    showToast('Pago eliminado')
    loadData()
  }

  async function handleSavePayEdit(e) {
    e.preventDefault()
    if (!selectedPayment || !editPayForm) return
    const amount = Number(editPayForm.amount)
    if (!amount || amount <= 0) return

    const newPrincipal = Number(editPayForm.principal) || 0
    const originalPrincipal = Number(selectedPayment.principal) || Number(selectedPayment.amount)

    // Actualizar pago
    await updateDebtPayment(selectedPayment.id, {
      amount,
      principal: newPrincipal,
      interest: Number(editPayForm.interest) || 0,
      account_id: editPayForm.account_id || null,
      date: editPayForm.date,
    })

    // Ajustar balance: sumar el principal viejo, restar el nuevo
    const newBalance = Math.max(0, Number(debt.current_balance) + originalPrincipal - newPrincipal)
    await updateDebt(id, { current_balance: newBalance })

    // Buscar y actualizar transacción asociada
    const matchedTx = linkedTx.find(t =>
      Number(t.amount) === Number(selectedPayment.amount) && t.date === selectedPayment.date
    )
    if (matchedTx) {
      await updateTransaction(matchedTx.id, {
        amount,
        account_id: editPayForm.account_id || null,
        date: editPayForm.date,
      })
    }

    closePayModal()
    showToast('Pago actualizado')
    loadData()
  }

  if (!debt) return <div className="px-4 py-6 text-center text-dark-500">Cargando...</div>

  const pctPaid = debt.original_amount > 0 ? ((debt.original_amount - debt.current_balance) / debt.original_amount) * 100 : 0

  // Resumen de movimientos vinculados
  const txIncome = linkedTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const txExpense = linkedTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <button onClick={() => navigate('/debts')} className="flex items-center gap-2 text-dark-400 hover:text-dark-200">
        <ArrowLeft size={18} /> Deudas
      </button>

      <div className="glass-card p-5">
        <h1 className="text-lg font-bold mb-1">{debt.name}</h1>
        {debt.creditor && <p className="text-xs text-dark-500 mb-3">{debt.direction === 'owed' ? 'Debo a' : 'Me debe'}: {debt.creditor}</p>}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center mb-3">
          <div><p className="text-xs text-dark-500">Monto original</p><p className="mono text-sm">{formatCurrency(debt.original_amount)}</p></div>
          <div><p className="text-xs text-dark-500">Saldo actual</p><p className="mono text-sm text-danger">{formatCurrency(debt.current_balance)}</p></div>
          <div><p className="text-xs text-dark-500">Tasa anual</p><p className="mono text-sm">{debt.interest_rate}%</p></div>
          <div><p className="text-xs text-dark-500">Pago mínimo</p><p className="mono text-sm">{formatCurrency(debt.min_payment)}</p></div>
        </div>
        <div className="h-2 bg-dark-700/50 rounded-full overflow-hidden">
          <div className="h-full bg-plat-500 rounded-full" style={{ width: `${pctPaid}%` }} />
        </div>
        <p className="text-xs text-dark-500 mt-1 text-center">{Math.round(pctPaid)}% pagado</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-800 rounded-xl p-1">
        {['resumen', 'planes', 'pagos', 'movimientos'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={cn('flex-1 py-2 text-xs sm:text-sm rounded-lg capitalize', tab === t ? 'bg-dark-700 text-dark-100 font-semibold' : 'text-dark-500')}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'resumen' && (
        <div className="glass-card p-4 space-y-3">
          <p className="text-sm text-dark-300">Total pagado: <span className="mono text-emerald">{formatCurrency(debt.original_amount - debt.current_balance)}</span></p>
          <p className="text-sm text-dark-300">Pagos realizados: <span className="mono">{payments.length}</span></p>
          {linkedTx.length > 0 && (
            <>
              <div className="border-t border-dark-700/30 pt-3">
                <p className="text-xs text-dark-500 uppercase tracking-wide mb-2">Impacto en cuentas</p>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-dark-800/50 rounded-xl p-2">
                    <p className="text-[10px] text-dark-500">Ingresos</p>
                    <p className="mono text-sm text-emerald">{formatCurrency(txIncome)}</p>
                  </div>
                  <div className="bg-dark-800/50 rounded-xl p-2">
                    <p className="text-[10px] text-dark-500">Gastos</p>
                    <p className="mono text-sm text-danger">{formatCurrency(txExpense)}</p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-dark-500">{linkedTx.length} movimiento{linkedTx.length !== 1 ? 's' : ''} en cuentas vinculado{linkedTx.length !== 1 ? 's' : ''}</p>
            </>
          )}
          {debt.notes && <p className="text-sm text-dark-500">{debt.notes}</p>}
        </div>
      )}

      {tab === 'planes' && (
        <div className="space-y-3">
          <button onClick={() => setShowPlanModal(true)} className="w-full py-2.5 text-sm text-plat-500 border border-plat-500/30 rounded-xl hover:bg-plat-500/10">
            <Plus size={16} className="inline mr-1" /> Crear plan
          </button>
          {plans.map(plan => {
            const schedule = calculateAmortization({
              balance: Number(debt.current_balance),
              annualRate: Number(debt.interest_rate),
              monthlyPayment: Number(plan.monthly_payment),
              targetMonths: Number(plan.target_months),
              strategy: plan.strategy,
              minPayment: Number(debt.min_payment),
            })
            const totalInterest = schedule.reduce((s, r) => s + r.interes, 0)
            return (
              <div key={plan.id} className="glass-card p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-dark-100">{plan.name}</h3>
                  <span className="text-xs text-dark-500">{DEBT_STRATEGIES[plan.strategy]}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div><p className="text-dark-500">Cuotas</p><p className="mono text-dark-200">{schedule.length}</p></div>
                  <div><p className="text-dark-500">Cuota mensual</p><p className="mono text-dark-200">{formatCurrency(schedule[0]?.cuotaTotal)}</p></div>
                  <div><p className="text-dark-500">Total intereses</p><p className="mono text-danger">{formatCurrency(totalInterest)}</p></div>
                </div>
                <AmortizationTable schedule={schedule} />
              </div>
            )
          })}
        </div>
      )}

      {tab === 'pagos' && (
        <div className="space-y-3">
          <button onClick={() => setShowPayModal(true)} className="w-full py-2.5 text-sm text-plat-500 border border-plat-500/30 rounded-xl hover:bg-plat-500/10">
            <Plus size={16} className="inline mr-1" /> Registrar pago
          </button>
          {payments.map(p => (
            <button key={p.id} onClick={() => setSelectedPayment(p)} className="w-full glass-card p-3 flex items-center justify-between text-left hover:bg-dark-800/50 transition-colors">
              <div>
                <p className="text-sm text-dark-200">{formatDateLong(p.date)}</p>
                <p className="text-xs text-dark-500">Capital: {formatCurrency(p.principal)} · Interés: {formatCurrency(p.interest)}</p>
                {p.account && <p className="text-xs text-dark-600">{p.account.name}</p>}
              </div>
              <span className="mono text-sm text-emerald">{formatCurrency(p.amount)}</span>
            </button>
          ))}
        </div>
      )}

      {tab === 'movimientos' && (
        <div className="space-y-3">
          <p className="text-xs text-dark-500">
            Transacciones en tus cuentas generadas por esta deuda. Se reflejan en el historial y en el balance de cada cuenta.
          </p>

          {linkedTx.length > 0 ? (
            <div className="glass-card divide-y divide-dark-700/30">
              {linkedTx.map(tx => (
                <div key={tx.id} className="flex items-center gap-3 p-3 hover:bg-dark-800/50 transition-colors">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0', tx.type === 'income' ? 'bg-emerald/15 text-emerald' : 'bg-danger/15 text-danger')}>
                    {tx.type === 'income' ? '+' : '-'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-dark-100 truncate">{tx.description || 'Movimiento'}</p>
                    <p className="text-xs text-dark-500">{tx.account?.name} · {formatDateLong(tx.date)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={cn('mono text-sm', getTransactionColor(tx.type))}>
                      {getTransactionSign(tx.type)}{formatCurrency(tx.amount)}
                    </span>
                    <button
                      onClick={() => setSelectedTx(tx)}
                      className="p-1.5 text-dark-600 hover:text-danger transition-colors"
                      title="Eliminar movimiento"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass-card p-6 text-center">
              <p className="text-sm text-dark-500">No hay movimientos vinculados</p>
              <p className="text-xs text-dark-600 mt-1">Los movimientos se crean automáticamente al registrar pagos con una cuenta seleccionada</p>
            </div>
          )}
        </div>
      )}

      {/* Modal plan */}
      <Modal isOpen={showPlanModal} onClose={() => setShowPlanModal(false)} title="Nuevo plan de pago">
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div><label className="block text-sm text-dark-400 mb-1.5">Nombre del plan</label><input type="text" value={planForm.name} onChange={e => setPlanForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Plan agresivo" className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Estrategia</label>
            <select value={planForm.strategy} onChange={e => setPlanForm(f => ({ ...f, strategy: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500">
              {Object.entries(DEBT_STRATEGIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          {planForm.strategy === 'fixed_payment' && <div><label className="block text-sm text-dark-400 mb-1.5">Cuota mensual</label><input type="number" inputMode="numeric" value={planForm.monthly_payment} onChange={e => setPlanForm(f => ({ ...f, monthly_payment: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>}
          {planForm.strategy === 'fixed_term' && <div><label className="block text-sm text-dark-400 mb-1.5">Meses</label><input type="number" inputMode="numeric" value={planForm.target_months} onChange={e => setPlanForm(f => ({ ...f, target_months: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>}
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl">Crear plan</button>
        </form>
      </Modal>

      {/* Modal pago */}
      <Modal isOpen={showPayModal} onClose={() => setShowPayModal(false)} title="Registrar pago">
        <form onSubmit={handlePay} className="space-y-4">
          <div><label className="block text-sm text-dark-400 mb-1.5">Monto total</label><input type="number" inputMode="numeric" value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm text-dark-400 mb-1.5">Capital</label><input type="number" inputMode="numeric" value={payForm.principal} onChange={e => setPayForm(f => ({ ...f, principal: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
            <div><label className="block text-sm text-dark-400 mb-1.5">Interés</label><input type="number" inputMode="numeric" value={payForm.interest} onChange={e => setPayForm(f => ({ ...f, interest: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          </div>
          <AccountSelector accounts={accounts} selectedId={payForm.account_id} onChange={v => setPayForm(f => ({ ...f, account_id: v }))} label="Cuenta (genera movimiento automático)" />
          <div><label className="block text-sm text-dark-400 mb-1.5">Fecha</label><input type="date" value={payForm.date} onChange={e => setPayForm(f => ({ ...f, date: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl">Registrar pago</button>
        </form>
      </Modal>

      {/* Modal confirmar eliminación de transacción */}
      <Modal isOpen={!!selectedTx} onClose={() => setSelectedTx(null)} title="Eliminar movimiento">
        {selectedTx && (
          <div className="space-y-4">
            <div className="text-center">
              <p className={cn('mono text-2xl', getTransactionColor(selectedTx.type))}>
                {getTransactionSign(selectedTx.type)}{formatCurrency(selectedTx.amount)}
              </p>
              <p className="text-sm text-dark-400 mt-1">{selectedTx.description}</p>
              <p className="text-xs text-dark-500 mt-1">{selectedTx.account?.name} · {formatDateLong(selectedTx.date)}</p>
            </div>
            <p className="text-xs text-dark-500 text-center">
              Esto eliminará el movimiento de la cuenta. El pago de deuda asociado NO se eliminará.
            </p>
            <button
              onClick={() => { if (confirm('¿Eliminar este movimiento?')) handleDeleteTx(selectedTx.id) }}
              className="w-full py-2.5 text-sm text-danger border border-danger/30 rounded-xl hover:bg-danger/10"
            >
              Eliminar movimiento
            </button>
          </div>
        )}
      </Modal>

      {/* Modal detalle / edición de pago */}
      <Modal isOpen={!!selectedPayment} onClose={closePayModal} title={editPayMode ? 'Editar pago' : 'Detalle del pago'}>
        {selectedPayment && !editPayMode && (
          <div className="space-y-4">
            <div className="text-center">
              <p className="mono text-2xl text-emerald">{formatCurrency(selectedPayment.amount)}</p>
              <p className="text-xs text-dark-500 mt-1">{formatDateLong(selectedPayment.date)}</p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-dark-500">Capital</span><span className="mono text-dark-200">{formatCurrency(selectedPayment.principal)}</span></div>
              <div className="flex justify-between"><span className="text-dark-500">Interés</span><span className="mono text-dark-200">{formatCurrency(selectedPayment.interest)}</span></div>
              {selectedPayment.account && (
                <div className="flex justify-between"><span className="text-dark-500">Cuenta</span><span className="text-dark-200">{selectedPayment.account.name}</span></div>
              )}
            </div>
            <p className="text-xs text-dark-600 text-center">
              Al eliminar, se restaurará el saldo de la deuda y se eliminará la transacción asociada.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => openPayEdit(selectedPayment)}
                className="py-2.5 text-sm text-plat-500 border border-plat-500/30 rounded-xl hover:bg-plat-500/10 flex items-center justify-center gap-1.5"
              >
                <Pencil size={14} /> Editar
              </button>
              <button
                onClick={() => { if (confirm('¿Eliminar este pago? Se restaurará el saldo de la deuda.')) handleDeletePayment(selectedPayment) }}
                className="py-2.5 text-sm text-danger border border-danger/30 rounded-xl hover:bg-danger/10"
              >
                Eliminar
              </button>
            </div>
          </div>
        )}

        {selectedPayment && editPayMode && editPayForm && (
          <form onSubmit={handleSavePayEdit} className="space-y-4">
            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Monto total</label>
              <input type="number" inputMode="numeric" value={editPayForm.amount} onChange={e => setEditPayForm(f => ({ ...f, amount: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-sm text-dark-400 mb-1.5">Capital</label><input type="number" inputMode="numeric" value={editPayForm.principal} onChange={e => setEditPayForm(f => ({ ...f, principal: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
              <div><label className="block text-sm text-dark-400 mb-1.5">Interés</label><input type="number" inputMode="numeric" value={editPayForm.interest} onChange={e => setEditPayForm(f => ({ ...f, interest: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
            </div>
            <AccountSelector accounts={accounts} selectedId={editPayForm.account_id} onChange={v => setEditPayForm(f => ({ ...f, account_id: v }))} label="Cuenta" />
            <div><label className="block text-sm text-dark-400 mb-1.5">Fecha</label><input type="date" value={editPayForm.date} onChange={e => setEditPayForm(f => ({ ...f, date: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setEditPayMode(false)} className="py-2.5 text-sm text-dark-400 border border-dark-700 rounded-xl hover:bg-dark-800">Cancelar</button>
              <button type="submit" className="py-2.5 text-sm bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400">Guardar</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
