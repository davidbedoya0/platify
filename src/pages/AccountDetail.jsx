import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import TransactionItem from '../components/TransactionItem'
import CategoryPicker from '../components/CategoryPicker'
import AccountSelector from '../components/AccountSelector'
import Modal from '../components/Modal'
import { useToast } from '../components/Toast'
import { getAccount, getAccountBalance, getTransactions, getCategories, getAccounts, deleteTransaction, updateTransaction, getBalanceUpdates, createBalanceUpdate, deleteBalanceUpdate } from '../lib/supabase'
import { recalculateUnidentified } from '../lib/balanceUpdates'
import { formatCurrency, formatDateLong, getTransactionSign, getTransactionColor, ACCOUNT_TYPES, cn, today } from '../lib/utils'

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

    showToast('Transacción actualizada')
    closeModal()
    loadData()
  }

  async function handleDelete(txId) {
    await deleteTransaction(txId)
    // Recalcular gastos no identificados
    await recalculateUnidentified(id)
    showToast('Transacción eliminada')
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
    showToast('Actualización eliminada')
    loadData()
  }

  if (!account) return <div className="px-4 py-6 text-center text-dark-500">Cargando...</div>

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <button onClick={() => navigate('/accounts')} className="flex items-center gap-2 text-dark-400 hover:text-dark-200">
        <ArrowLeft size={18} /> Cuentas
      </button>

      <div className="glass-card p-5 text-center">
        <span className="text-3xl">{ACCOUNT_TYPES[account.type]?.icon}</span>
        <h1 className="text-lg font-bold mt-2">{account.name}</h1>
        <p className="text-xs text-dark-500 mb-2">{ACCOUNT_TYPES[account.type]?.label}</p>
        <p className="mono text-2xl text-dark-100">{formatCurrency(balance)}</p>
        <button
          onClick={() => { setBalanceForm({ balance: '', date: today(), notes: '' }); setShowBalanceModal(true) }}
          className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-sm text-plat-500 border border-plat-500/30 rounded-xl hover:bg-plat-500/10 transition-colors"
        >
          <RefreshCw size={14} /> Actualizar balance
        </button>
      </div>

      {/* Historial de actualizaciones de balance */}
      {balanceUpdates.length > 0 && (
        <div className="glass-card p-4">
          <h2 className="text-sm font-semibold text-dark-300 mb-3">Actualizaciones de balance</h2>
          <div className="space-y-2">
            {[...balanceUpdates].reverse().map(bu => (
              <div key={bu.id} className="flex items-center justify-between py-2 px-3 bg-dark-800/50 rounded-xl">
                <div>
                  <p className="text-sm mono text-dark-100">{formatCurrency(bu.balance)}</p>
                  <p className="text-xs text-dark-500">{formatDateLong(bu.date)}</p>
                  {bu.notes && <p className="text-xs text-dark-500 mt-0.5">{bu.notes}</p>}
                </div>
                <button
                  onClick={() => { if (confirm('¿Eliminar esta actualización de balance?')) handleDeleteBalanceUpdate(bu.id) }}
                  className="p-1.5 text-dark-500 hover:text-danger transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass-card p-4">
        <h2 className="text-sm font-semibold text-dark-300 mb-3">Movimientos recientes</h2>
        {transactions.length > 0 ? (
          <div className="space-y-1">
            {transactions.map(tx => (
              <TransactionItem key={tx.id} transaction={tx} onClick={setSelectedTx} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-dark-500 text-center py-4">Sin movimientos</p>
        )}
      </div>

      {/* Modal actualizar balance */}
      <Modal isOpen={showBalanceModal} onClose={() => setShowBalanceModal(false)} title="Actualizar balance">
        <form onSubmit={handleSaveBalanceUpdate} className="space-y-4">
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Balance actual real</label>
            <input
              type="number"
              inputMode="decimal"
              value={balanceForm.balance}
              onChange={e => setBalanceForm(f => ({ ...f, balance: e.target.value }))}
              placeholder="0"
              autoFocus
              className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-4 text-2xl mono text-dark-100 text-center focus:outline-none focus:border-plat-500"
            />
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Fecha</label>
            <input
              type="date"
              value={balanceForm.date}
              onChange={e => setBalanceForm(f => ({ ...f, date: e.target.value }))}
              className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
            />
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Nota (opcional)</label>
            <input
              type="text"
              value={balanceForm.notes}
              onChange={e => setBalanceForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Ej: Revisé el extracto bancario"
              className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
            />
          </div>
          <p className="text-xs text-dark-500">
            Si hay diferencia entre el balance esperado y el real, se registrará automáticamente un gasto o ingreso "No Identificado".
          </p>
          <button
            type="submit"
            disabled={savingBalance || balanceForm.balance === ''}
            className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400 transition-colors disabled:opacity-50"
          >
            {savingBalance ? 'Guardando...' : 'Actualizar balance'}
          </button>
        </form>
      </Modal>

      {/* Modal de detalle / edición */}
      <Modal isOpen={!!selectedTx} onClose={closeModal} title={editMode ? 'Editar transacción' : 'Detalle'}>
        {selectedTx && !editMode && (
          <div className="space-y-4">
            <div className="text-center">
              <span className="text-3xl">{selectedTx.debt ? '🏦' : (selectedTx.category?.icon || '📦')}</span>
              <p className={cn('mono text-2xl mt-2', getTransactionColor(selectedTx.type))}>
                {getTransactionSign(selectedTx.type)}{formatCurrency(selectedTx.amount)}
              </p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-dark-500">Descripción</span><span className="text-dark-200">{selectedTx.description || '-'}</span></div>
              <div className="flex justify-between"><span className="text-dark-500">Tipo</span><span className="text-dark-200">{selectedTx.type === 'income' ? 'Ingreso' : selectedTx.type === 'expense' ? 'Gasto' : 'Transferencia'}</span></div>
              <div className="flex justify-between"><span className="text-dark-500">Categoría</span><span className="text-dark-200">{selectedTx.category?.name || '-'}</span></div>
              <div className="flex justify-between"><span className="text-dark-500">Cuenta</span><span className="text-dark-200">{selectedTx.account?.name || '-'}</span></div>
              {selectedTx.debt && (
                <div className="flex justify-between"><span className="text-dark-500">Deuda</span><span className="text-plat-500">{selectedTx.debt.name}</span></div>
              )}
              <div className="flex justify-between"><span className="text-dark-500">Fecha</span><span className="text-dark-200">{formatDateLong(selectedTx.date)}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => openEdit(selectedTx)}
                className="py-2.5 text-sm text-plat-500 border border-plat-500/30 rounded-xl hover:bg-plat-500/10 flex items-center justify-center gap-1.5"
              >
                <Pencil size={14} /> Editar
              </button>
              <button
                onClick={() => { if (confirm('¿Eliminar esta transacción?')) handleDelete(selectedTx.id) }}
                className="py-2.5 text-sm text-danger border border-danger/30 rounded-xl hover:bg-danger/10"
              >
                Eliminar
              </button>
            </div>
          </div>
        )}

        {selectedTx && editMode && editForm && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Tipo</label>
              <div className="flex gap-2">
                {[{ key: 'expense', label: 'Gasto' }, { key: 'income', label: 'Ingreso' }].map(t => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setEditForm(f => ({ ...f, type: t.key, category_id: '' }))}
                    className={cn(
                      'flex-1 py-2 text-sm rounded-xl border',
                      editForm.type === t.key
                        ? t.key === 'expense' ? 'border-danger text-danger bg-danger/10' : 'border-emerald text-emerald bg-emerald/10'
                        : 'border-dark-700 text-dark-400'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Monto</label>
              <input
                type="number"
                inputMode="numeric"
                value={editForm.amount}
                onChange={e => setEditForm(f => ({ ...f, amount: e.target.value }))}
                className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-lg mono text-dark-100 text-center focus:outline-none focus:border-plat-500"
              />
            </div>

            {editForm.type !== 'transfer' && (
              <div>
                <label className="block text-sm text-dark-400 mb-2">Categoría</label>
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
              <label className="block text-sm text-dark-400 mb-1.5">Descripción</label>
              <input
                type="text"
                value={editForm.description}
                onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Descripción..."
                className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
              />
            </div>

            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Fecha</label>
              <input
                type="date"
                value={editForm.date}
                onChange={e => setEditForm(f => ({ ...f, date: e.target.value }))}
                className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="py-2.5 text-sm text-dark-400 border border-dark-700 rounded-xl hover:bg-dark-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="py-2.5 text-sm bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400"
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
