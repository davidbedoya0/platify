import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Pencil, RefreshCw, Trash2, Landmark, Smartphone, Banknote, CreditCard, PiggyBank, Wallet, Package } from 'lucide-react'
import TransactionItem from '../components/TransactionItem'
import CategoryPicker from '../components/CategoryPicker'
import AccountSelector from '../components/AccountSelector'
import Modal from '../components/Modal'
import { useToast } from '../components/Toast'
import { getAccount, getAccountBalance, getTransactions, getCategories, getAccounts, deleteTransaction, updateTransaction, getBalanceUpdates, createBalanceUpdate, deleteBalanceUpdate } from '../lib/supabase'
import { recalculateUnidentified } from '../lib/balanceUpdates'
import { formatCurrency, formatDateLong, getTransactionSign, getTransactionColor, ACCOUNT_TYPES, cn, today } from '../lib/utils'

const ACCOUNT_ICONS = {
  bank: Landmark,
  digital: Smartphone,
  cash: Banknote,
  credit_card: CreditCard,
  savings: PiggyBank,
}

export default function AccountDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [account, setAccount] = useState(null)
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [accounts, setAccounts] = useState([])
  const [selectedTx, setSelectedTx] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(null)

  // Balance update state
  const [balanceUpdates, setBalanceUpdates] = useState([])
  const [showBalanceModal, setShowBalanceModal] = useState(false)
  const [balanceForm, setBalanceForm] = useState({ balance: '', date: today(), notes: '' })
  const [savingBalance, setSavingBalance] = useState(false)

  useEffect(() => { loadData() }, [id])

  async function loadData() {
    const [accRes, balRes, txRes, catRes, accsRes, buRes] = await Promise.all([
      getAccount(id),
      getAccountBalance(id),
      getTransactions({ account_id: id, limit: 50 }),
      getCategories(),
      getAccounts(),
      getBalanceUpdates(id),
    ])
    setAccount(accRes.data)
    setBalance(Number(balRes.data || 0))
    setTransactions(txRes.data || [])
    setCategories(catRes.data || [])
    setAccounts(accsRes.data || [])
    setBalanceUpdates(buRes.data || [])
  }

  function openEdit(tx) {
    setEditForm({
      amount: String(tx.amount),
      type: tx.type,
      category_id: tx.category_id || '',
      account_id: tx.account_id || '',
      description: tx.description || '',
      date: tx.date,
    })
    setEditMode(true)
  }

  async function handleSaveEdit(e) {
    e.preventDefault()
    if (!selectedTx || !editForm) return
    const amount = Number(editForm.amount)
    if (!amount || amount <= 0) return

    await updateTransaction(selectedTx.id, {
      amount,
      type: editForm.type,
      category_id: editForm.category_id || null,
      account_id: editForm.account_id || null,
      description: editForm.description || null,
      date: editForm.date,
    })

    // Recalcular gastos no identificados
    await recalculateUnidentified(id)

    showToast('Transaccion actualizada')
    closeModal()
    loadData()
  }

  async function handleDelete(txId) {
    await deleteTransaction(txId)
    // Recalcular gastos no identificados
    await recalculateUnidentified(id)
    showToast('Transaccion eliminada')
    closeModal()
    loadData()
  }

  function closeModal() {
    setSelectedTx(null)
    setEditMode(false)
    setEditForm(null)
  }

  // Balance update handlers
  async function handleSaveBalanceUpdate(e) {
    e.preventDefault()
    const bal = Number(balanceForm.balance)
    if (isNaN(bal)) return
    setSavingBalance(true)

    try {
      await createBalanceUpdate({
        account_id: id,
        balance: bal,
        date: balanceForm.date,
        notes: balanceForm.notes || null,
      })

      // Recalcular gastos no identificados
      await recalculateUnidentified(id)

      showToast('Balance actualizado')
      setShowBalanceModal(false)
      setBalanceForm({ balance: '', date: today(), notes: '' })
      loadData()
    } catch {
      showToast('Error al actualizar balance', 'error')
    }
    setSavingBalance(false)
  }

  async function handleDeleteBalanceUpdate(buId) {
    await deleteBalanceUpdate(buId)
    await recalculateUnidentified(id)
    showToast('Actualizacion eliminada')
    loadData()
  }

  function AccountIcon({ type, size = 24, className = '' }) {
    const Icon = ACCOUNT_ICONS[type] || Wallet
    return <Icon size={size} className={className} />
  }

  if (!account) return <div className="px-4 lg:px-8 py-6 text-center text-surface-400">Cargando...</div>

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-6">
      {/* Back nav */}
      <button onClick={() => navigate('/app/accounts')} className="flex items-center gap-2 text-surface-400 hover:text-surface-200 transition-colors cursor-pointer">
        <ArrowLeft size={18} /> Cuentas
      </button>

      {/* Account header card */}
      <div className="card p-6 text-center border border-white/[0.06]">
        <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center mx-auto">
          <AccountIcon type={account.type} size={28} className="text-brand-500" />
        </div>
        <h1 className="text-lg font-bold text-surface-50 mt-3">{account.name}</h1>
        <p className="text-xs text-surface-400 font-medium mb-3">{ACCOUNT_TYPES[account.type]?.label}</p>
        <p className="mono text-3xl font-semibold text-surface-50">{formatCurrency(balance)}</p>
        <button
          onClick={() => { setBalanceForm({ balance: '', date: today(), notes: '' }); setShowBalanceModal(true) }}
          className="btn-secondary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-xl cursor-pointer"
        >
          <RefreshCw size={14} /> Actualizar balance
        </button>
      </div>

      {/* Desktop two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main column: Transactions */}
        <div className="lg:col-span-2">
          <div className="card p-5 border border-white/[0.06]">
            <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-4">Movimientos recientes</h2>
            {transactions.length > 0 ? (
              <div className="space-y-1">
                {transactions.map(tx => (
                  <TransactionItem key={tx.id} transaction={tx} onClick={setSelectedTx} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-surface-400 text-center py-8">Sin movimientos</p>
            )}
          </div>
        </div>

        {/* Sidebar: Balance updates */}
        <div className="lg:col-span-1">
          {balanceUpdates.length > 0 && (
            <div className="card p-5 border border-white/[0.06]">
              <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-4">Actualizaciones de balance</h2>
              <div className="space-y-2">
                {[...balanceUpdates].reverse().map(bu => (
                  <div key={bu.id} className="flex items-center justify-between py-2.5 px-3 bg-surface-900/50 rounded-xl border border-white/[0.06]">
                    <div className="min-w-0">
                      <p className="text-sm mono font-medium text-surface-100">{formatCurrency(bu.balance)}</p>
                      <p className="text-xs text-surface-400">{formatDateLong(bu.date)}</p>
                      {bu.notes && <p className="text-xs text-surface-500 mt-0.5 truncate">{bu.notes}</p>}
                    </div>
                    <button
                      onClick={() => { if (confirm('¿Eliminar esta actualizacion de balance?')) handleDeleteBalanceUpdate(bu.id) }}
                      className="p-1.5 text-surface-500 hover:text-expense transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal actualizar balance */}
      <Modal isOpen={showBalanceModal} onClose={() => setShowBalanceModal(false)} title="Actualizar balance">
        <form onSubmit={handleSaveBalanceUpdate} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Balance actual real</label>
            <input
              type="number"
              inputMode="decimal"
              value={balanceForm.balance}
              onChange={e => setBalanceForm(f => ({ ...f, balance: e.target.value }))}
              placeholder="0"
              autoFocus
              className="input w-full text-2xl mono text-center py-4"
            />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Fecha</label>
            <input
              type="date"
              value={balanceForm.date}
              onChange={e => setBalanceForm(f => ({ ...f, date: e.target.value }))}
              className="input w-full"
            />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Nota (opcional)</label>
            <input
              type="text"
              value={balanceForm.notes}
              onChange={e => setBalanceForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Ej: Revise el extracto bancario"
              className="input w-full"
            />
          </div>
          <p className="text-xs text-surface-500">
            Si hay diferencia entre el balance esperado y el real, se registrara automaticamente un gasto o ingreso "No Identificado".
          </p>
          <button
            type="submit"
            disabled={savingBalance || balanceForm.balance === ''}
            className="btn-primary w-full py-3 rounded-xl font-bold cursor-pointer disabled:opacity-50"
          >
            {savingBalance ? 'Guardando...' : 'Actualizar balance'}
          </button>
        </form>
      </Modal>

      {/* Modal de detalle / edicion */}
      <Modal isOpen={!!selectedTx} onClose={closeModal} title={editMode ? 'Editar transaccion' : 'Detalle'}>
        {selectedTx && !editMode && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="w-12 h-12 rounded-xl bg-surface-800 flex items-center justify-center mx-auto">
                {selectedTx.debt ? (
                  <Landmark size={22} className="text-surface-300" />
                ) : selectedTx.category?.icon ? (
                  <span className="text-xl">{selectedTx.category.icon}</span>
                ) : (
                  <Package size={22} className="text-surface-300" />
                )}
              </div>
              <p className={cn('mono text-2xl font-semibold mt-3', getTransactionColor(selectedTx.type))}>
                {getTransactionSign(selectedTx.type)}{formatCurrency(selectedTx.amount)}
              </p>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                <span className="text-surface-400">Descripcion</span>
                <span className="text-surface-200">{selectedTx.description || '-'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                <span className="text-surface-400">Tipo</span>
                <span className="text-surface-200">{selectedTx.type === 'income' ? 'Ingreso' : selectedTx.type === 'expense' ? 'Gasto' : 'Transferencia'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                <span className="text-surface-400">Categoria</span>
                <span className="text-surface-200">{selectedTx.category?.name || '-'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                <span className="text-surface-400">Cuenta</span>
                <span className="text-surface-200">{selectedTx.account?.name || '-'}</span>
              </div>
              {selectedTx.debt && (
                <div className="flex justify-between py-1.5 border-b border-white/[0.06]">
                  <span className="text-surface-400">Deuda</span>
                  <span className="text-brand-500">{selectedTx.debt.name}</span>
                </div>
              )}
              <div className="flex justify-between py-1.5">
                <span className="text-surface-400">Fecha</span>
                <span className="text-surface-200">{formatDateLong(selectedTx.date)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => openEdit(selectedTx)}
                className="btn-secondary py-2.5 text-sm rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Pencil size={14} /> Editar
              </button>
              <button
                onClick={() => { if (confirm('¿Eliminar esta transaccion?')) handleDelete(selectedTx.id) }}
                className="py-2.5 text-sm text-expense border border-expense/30 rounded-xl hover:bg-expense/10 transition-colors cursor-pointer"
              >
                Eliminar
              </button>
            </div>
          </div>
        )}

        {selectedTx && editMode && editForm && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Tipo</label>
              <div className="flex gap-2">
                {[{ key: 'expense', label: 'Gasto' }, { key: 'income', label: 'Ingreso' }].map(t => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setEditForm(f => ({ ...f, type: t.key, category_id: '' }))}
                    className={cn(
                      'flex-1 py-2 text-sm rounded-xl border transition-colors cursor-pointer',
                      editForm.type === t.key
                        ? t.key === 'expense' ? 'border-expense text-expense bg-expense/10' : 'border-income text-income bg-income/10'
                        : 'border-white/[0.06] text-surface-400 hover:border-surface-600'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Monto</label>
              <input
                type="number"
                inputMode="numeric"
                value={editForm.amount}
                onChange={e => setEditForm(f => ({ ...f, amount: e.target.value }))}
                className="input w-full text-lg mono text-center"
              />
            </div>

            {editForm.type !== 'transfer' && (
              <div>
                <label className="text-xs text-surface-400 font-medium block mb-2">Categoria</label>
                <CategoryPicker
                  categories={categories}
                  selectedId={editForm.category_id}
                  onSelect={catId => setEditForm(f => ({ ...f, category_id: catId }))}
                  type={editForm.type}
                />
              </div>
            )}

            <AccountSelector
              accounts={accounts}
              selectedId={editForm.account_id}
              onChange={v => setEditForm(f => ({ ...f, account_id: v }))}
              label="Cuenta"
            />

            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Descripcion</label>
              <input
                type="text"
                value={editForm.description}
                onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Descripcion..."
                className="input w-full"
              />
            </div>

            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Fecha</label>
              <input
                type="date"
                value={editForm.date}
                onChange={e => setEditForm(f => ({ ...f, date: e.target.value }))}
                className="input w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="btn-ghost py-2.5 text-sm rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary py-2.5 text-sm rounded-xl font-bold cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
