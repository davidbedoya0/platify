import { useState, useEffect } from 'react'
import { Search, Pencil } from 'lucide-react'
import TransactionItem from '../components/TransactionItem'
import CategoryPicker from '../components/CategoryPicker'
import SubcategoryPicker from '../components/SubcategoryPicker'
import AccountSelector from '../components/AccountSelector'
import Modal from '../components/Modal'
import BudgetItemPicker from '../components/BudgetItemPicker'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { getTransactions, getCategories, getSubcategories, getAccounts, deleteTransaction, updateTransaction } from '../lib/supabase'
import { recalculateUnidentified } from '../lib/balanceUpdates'
import { formatCurrency, formatDateLong, getTransactionSign, getTransactionColor, cn } from '../lib/utils'

export default function History() {
  const { showToast } = useToast()
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterAccount, setFilterAccount] = useState('')
  const [selectedTx, setSelectedTx] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(null)
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const LIMIT = 30

  useEffect(() => {
    Promise.all([getCategories(), getSubcategories(), getAccounts()]).then(([c, s, a]) => {
      setCategories(c.data || [])
      setSubcategories(s.data || [])
      setAccounts(a.data || [])
    })
  }, [])

  useEffect(() => {
    setOffset(0)
    setHasMore(true)
    loadTransactions(0, true)
  }, [search, filterType, filterCategory, filterAccount])

  async function loadTransactions(newOffset = 0, replace = false) {
    setLoading(true)
    const filters = { limit: LIMIT, offset: newOffset }
    if (filterType) filters.type = filterType
    if (filterCategory) filters.category_id = filterCategory
    if (filterAccount) filters.account_id = filterAccount
    if (search) filters.search = search

    const { data } = await getTransactions(filters)
    const items = data || []
    setTransactions(prev => replace ? items : [...prev, ...items])
    setHasMore(items.length === LIMIT)
    setOffset(newOffset + LIMIT)
    setLoading(false)
  }

  async function handleDelete(id) {
    const tx = transactions.find(t => t.id === id)
    await deleteTransaction(id)
    if (tx?.account_id) await recalculateUnidentified(tx.account_id)
    setTransactions(prev => prev.filter(t => t.id !== id))
    setSelectedTx(null)
    setEditMode(false)
    showToast('Transacción eliminada')
  }

  function openEdit(tx) {
    setEditForm({
      amount: String(tx.amount),
      type: tx.type,
      category_id: tx.category_id || '',
      subcategory_id: tx.subcategory_id || '',
      account_id: tx.account_id || '',
      budget_item_id: tx.budget_item_id || '',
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
      subcategory_id: editForm.subcategory_id || null,
      account_id: editForm.account_id || null,
      budget_item_id: editForm.budget_item_id || null,
      description: editForm.description || null,
      date: editForm.date,
    })

    const accountIds = new Set([selectedTx.account_id, editForm.account_id].filter(Boolean))
    await Promise.all([...accountIds].map(accId => recalculateUnidentified(accId)))

    showToast('Transacción actualizada')
    setSelectedTx(null)
    setEditMode(false)
    setEditForm(null)
    loadTransactions(0, true)
  }

  function closeModal() {
    setSelectedTx(null)
    setEditMode(false)
    setEditForm(null)
  }

  const grouped = transactions.reduce((acc, tx) => {
    const key = tx.date
    if (!acc[key]) acc[key] = []
    acc[key].push(tx)
    return acc
  }, {})

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1000px] mx-auto space-y-5">
      <h1 className="text-xl font-semibold text-surface-50">Historial</h1>

      {/* Search & filters */}
      <div className="lg:flex lg:items-center lg:gap-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar transacciones..."
            className="input pl-10"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 mt-3 lg:mt-0 lg:pb-0 shrink-0">
          {[{ key: '', label: 'Todos' }, { key: 'expense', label: 'Gastos' }, { key: 'income', label: 'Ingresos' }, { key: 'transfer', label: 'Transferencias' }].map(f => (
            <button
              key={f.key}
              onClick={() => setFilterType(f.key)}
              className={cn(
                'px-3 py-1.5 text-xs rounded-lg whitespace-nowrap border transition-colors cursor-pointer',
                filterType === f.key
                  ? 'border-brand-500/40 text-brand-500 bg-brand-500/10'
                  : 'border-white/[0.08] text-surface-300 hover:border-white/[0.15]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction list */}
      {Object.keys(grouped).length > 0 ? (
        <div className="space-y-5">
          {Object.entries(grouped).map(([date, txs]) => (
            <div key={date}>
              <p className="text-[11px] text-surface-400 font-medium mb-2 px-1 uppercase tracking-wider">{formatDateLong(date)}</p>
              <div className="card divide-y divide-white/[0.04]">
                {txs.map(tx => (
                  <TransactionItem key={tx.id} transaction={tx} onClick={setSelectedTx} />
                ))}
              </div>
            </div>
          ))}
          {hasMore && (
            <button
              onClick={() => loadTransactions(offset)}
              disabled={loading}
              className="w-full py-2.5 text-sm text-brand-500 hover:text-brand-400 cursor-pointer"
            >
              {loading ? 'Cargando...' : 'Cargar más'}
            </button>
          )}
        </div>
      ) : (
        !loading && <EmptyState icon={Search} title="Sin transacciones" description="No se encontraron transacciones con estos filtros" />
      )}

      {/* Detail / Edit modal */}
      <Modal isOpen={!!selectedTx} onClose={closeModal} title={editMode ? 'Editar transacción' : 'Detalle'}>
        {selectedTx && !editMode && (
          <div className="space-y-5">
            <div className="text-center py-2">
              <p className={cn('mono text-3xl font-semibold', getTransactionColor(selectedTx.type))}>
                {getTransactionSign(selectedTx.type)}{formatCurrency(selectedTx.amount)}
              </p>
            </div>
            <div className="space-y-3 text-sm">
              {[
                ['Descripción', selectedTx.description || '-'],
                ['Tipo', selectedTx.type === 'income' ? 'Ingreso' : selectedTx.type === 'expense' ? 'Gasto' : 'Transferencia'],
                ['Categoría', selectedTx.category ? `${selectedTx.category.icon || ''} ${selectedTx.category.name}` : '-'],
                selectedTx.subcategory && ['Subcategoría', `${selectedTx.subcategory.icon || ''} ${selectedTx.subcategory.name}`],
                ['Cuenta', selectedTx.account?.name || '-'],
                selectedTx.debt && ['Deuda', selectedTx.debt.name],
                selectedTx.budget_item && ['Presupuesto', selectedTx.budget_item.label],
                ['Fecha', formatDateLong(selectedTx.date)],
              ].filter(Boolean).map(([label, value], i) => (
                <div key={i} className="flex justify-between items-center py-1 border-b border-white/[0.04] last:border-0">
                  <span className="text-surface-400">{label}</span>
                  <span className="text-surface-100">{value}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={() => openEdit(selectedTx)}
                className="btn-secondary flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Pencil size={14} /> Editar
              </button>
              <button
                onClick={() => { if (confirm('¿Eliminar esta transacción?')) handleDelete(selectedTx.id) }}
                className="py-2.5 text-sm text-expense border border-expense/30 rounded-lg hover:bg-expense/10 cursor-pointer transition-colors"
              >
                Eliminar
              </button>
            </div>
          </div>
        )}

        {selectedTx && editMode && editForm && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="block text-xs text-surface-400 font-medium mb-1.5">Tipo</label>
              <div className="flex gap-2">
                {[{ key: 'expense', label: 'Gasto' }, { key: 'income', label: 'Ingreso' }].map(t => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setEditForm(f => ({ ...f, type: t.key, category_id: '' }))}
                    className={cn(
                      'flex-1 py-2 text-sm rounded-lg border cursor-pointer transition-colors',
                      editForm.type === t.key
                        ? t.key === 'expense' ? 'border-expense/40 text-expense bg-expense/10' : 'border-income/40 text-income bg-income/10'
                        : 'border-white/[0.08] text-surface-400'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-surface-400 font-medium mb-1.5">Monto</label>
              <input
                type="number"
                inputMode="numeric"
                value={editForm.amount}
                onChange={e => setEditForm(f => ({ ...f, amount: e.target.value }))}
                className="input text-lg mono text-center py-3"
              />
            </div>

            {editForm.type !== 'transfer' && (
              <div>
                <label className="block text-xs text-surface-400 font-medium mb-2">Categoría</label>
                <CategoryPicker categories={categories} selectedId={editForm.category_id} onSelect={id => setEditForm(f => ({ ...f, category_id: id }))} type={editForm.type} />
              </div>
            )}

            {editForm.type !== 'transfer' && (
              <SubcategoryPicker subcategories={subcategories} selectedId={editForm.subcategory_id} onSelect={id => setEditForm(f => ({ ...f, subcategory_id: id }))} type={editForm.type} />
            )}

            <AccountSelector accounts={accounts} selectedId={editForm.account_id} onChange={v => setEditForm(f => ({ ...f, account_id: v }))} label="Cuenta" />

            {editForm.type !== 'transfer' && (
              <BudgetItemPicker date={editForm.date} selectedId={editForm.budget_item_id} onSelect={id => setEditForm(f => ({ ...f, budget_item_id: id }))} transactionType={editForm.type} />
            )}

            <div>
              <label className="block text-xs text-surface-400 font-medium mb-1.5">Descripción</label>
              <input type="text" value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} placeholder="Descripción..." className="input" />
            </div>

            <div>
              <label className="block text-xs text-surface-400 font-medium mb-1.5">Fecha</label>
              <input type="date" value={editForm.date} onChange={e => setEditForm(f => ({ ...f, date: e.target.value }))} className="input" />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button type="button" onClick={() => setEditMode(false)} className="btn-secondary cursor-pointer">Cancelar</button>
              <button type="submit" className="btn-primary cursor-pointer">Guardar</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
