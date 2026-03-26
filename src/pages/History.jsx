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
    // Recalcular gastos no identificados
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

    // Recalcular gastos no identificados para cuentas afectadas
    const accountIds = new Set([selectedTx.account_id, editForm.account_id].filter(Boolean))
    await Promise.all([...accountIds].map(accId => recalculateUnidentified(accId)))

    showToast('Transacción actualizada')
    setSelectedTx(null)
    setEditMode(false)
    setEditForm(null)
    // Recargar para reflejar cambios
    loadTransactions(0, true)
  }

  function closeModal() {
    setSelectedTx(null)
    setEditMode(false)
    setEditForm(null)
  }

  // Agrupar por fecha
  const grouped = transactions.reduce((acc, tx) => {
    const key = tx.date
    if (!acc[key]) acc[key] = []
    acc[key].push(tx)
    return acc
  }, {})

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Historial</h1>

      {/* Búsqueda y filtros — desktop: lado a lado */}
      <div className="lg:flex lg:items-center lg:gap-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar..."
            className="w-full bg-dark-800 border border-dark-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
          />
        </div>

        {/* Filtros rápidos */}
        <div className="flex gap-2 overflow-x-auto pb-1 mt-3 lg:mt-0 lg:pb-0 shrink-0">
        {[{ key: '', label: 'Todos' }, { key: 'expense', label: 'Gastos' }, { key: 'income', label: 'Ingresos' }, { key: 'transfer', label: 'Transfers' }].map(f => (
          <button
            key={f.key}
            onClick={() => setFilterType(f.key)}
            className={cn(
              'px-3 py-1.5 text-xs rounded-lg whitespace-nowrap border transition-colors',
              filterType === f.key
                ? 'border-plat-500 text-plat-500 bg-plat-500/10'
                : 'border-dark-700 text-dark-400 hover:border-dark-600'
            )}
          >
            {f.label}
          </button>
        ))}
        </div>
      </div>

      {/* Lista agrupada */}
      {Object.keys(grouped).length > 0 ? (
        <div className="space-y-4">
          {Object.entries(grouped).map(([date, txs]) => (
            <div key={date}>
              <p className="text-xs text-dark-500 mb-2 px-1">{formatDateLong(date)}</p>
              <div className="glass-card divide-y divide-dark-700/30">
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
              className="w-full py-2.5 text-sm text-plat-500 hover:text-plat-400"
            >
              {loading ? 'Cargando...' : 'Cargar más'}
            </button>
          )}
        </div>
      ) : (
        !loading && <EmptyState icon={Search} title="Sin transacciones" description="No se encontraron transacciones con estos filtros" />
      )}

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
              {selectedTx.subcategory && <div className="flex justify-between"><span className="text-dark-500">Subcategoría</span><span className="text-dark-200">{selectedTx.subcategory.icon} {selectedTx.subcategory.name}</span></div>}
              <div className="flex justify-between"><span className="text-dark-500">Cuenta</span><span className="text-dark-200">{selectedTx.account?.name || '-'}</span></div>
              {selectedTx.debt && (
                <div className="flex justify-between"><span className="text-dark-500">Deuda</span><span className="text-plat-500">{selectedTx.debt.name}</span></div>
              )}
              {selectedTx.budget_item && (
                <div className="flex justify-between"><span className="text-dark-500">Presupuesto</span><span className="text-plat-500">{selectedTx.budget_item.label}</span></div>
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
            {/* Tipo */}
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

            {/* Monto */}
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

            {/* Categoría */}
            {editForm.type !== 'transfer' && (
              <div>
                <label className="block text-sm text-dark-400 mb-2">Categoría</label>
                <CategoryPicker
                  categories={categories}
                  selectedId={editForm.category_id}
                  onSelect={id => setEditForm(f => ({ ...f, category_id: id }))}
                  type={editForm.type}
                />
              </div>
            )}

            {/* Subcategoría */}
            {editForm.type !== 'transfer' && (
              <SubcategoryPicker
                subcategories={subcategories}
                selectedId={editForm.subcategory_id}
                onSelect={id => setEditForm(f => ({ ...f, subcategory_id: id }))}
                type={editForm.type}
              />
            )}

            {/* Cuenta */}
            <AccountSelector
              accounts={accounts}
              selectedId={editForm.account_id}
              onChange={v => setEditForm(f => ({ ...f, account_id: v }))}
              label="Cuenta"
            />

            {/* Asociar a presupuesto */}
            {editForm.type !== 'transfer' && (
              <BudgetItemPicker
                date={editForm.date}
                selectedId={editForm.budget_item_id}
                onSelect={id => setEditForm(f => ({ ...f, budget_item_id: id }))}
                transactionType={editForm.type}
              />
            )}

            {/* Descripción */}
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

            {/* Fecha */}
            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Fecha</label>
              <input
                type="date"
                value={editForm.date}
                onChange={e => setEditForm(f => ({ ...f, date: e.target.value }))}
                className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
              />
            </div>

            {/* Acciones */}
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
