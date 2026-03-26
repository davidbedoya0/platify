import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Landmark, ArrowLeft, Pencil } from 'lucide-react'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import AccountSelector from '../components/AccountSelector'
import CategoryPicker from '../components/CategoryPicker'
import { useToast } from '../components/Toast'
import PersonaSearchInput from '../components/PersonaSearchInput'
import { getDebts, createDebt, updateDebt, getAccounts, getCategories, getPersonas, createPersona, createTransaction, getTransactions, updateTransaction, getOrCreateDebtCategory } from '../lib/supabase'
import { formatCurrency, cn, today } from '../lib/utils'

const EMPTY_FORM = {
  name: '', original_amount: '', current_balance: '', interest_rate: '',
  min_payment: '', direction: 'owed', creditor: '', is_active: true, notes: '',
  registerTransaction: false, account_id: '', category_id: '', person_id: '',
}

export default function Debts() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [debts, setDebts] = useState([])
  const [accounts, setAccounts] = useState([])
  const [categories, setCategories] = useState([])
  const [personas, setPersonas] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [editDebt, setEditDebt] = useState(null)
  const [editForm, setEditForm] = useState(null)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const [debtsRes, accRes, catRes, perRes] = await Promise.all([getDebts(), getAccounts(), getCategories(), getPersonas()])
    setDebts(debtsRes.data || [])
    setAccounts(accRes.data || [])
    setCategories(catRes.data || [])
    setPersonas(perRes.data || [])
  }

  const owed = debts.filter(d => d.direction === 'owed' && d.is_active)
  const receivable = debts.filter(d => d.direction === 'receivable' && d.is_active)
  const inactive = debts.filter(d => !d.is_active)
  const totalOwed = owed.reduce((s, d) => s + Number(d.current_balance), 0)
  const totalReceivable = receivable.reduce((s, d) => s + Number(d.current_balance), 0)

  async function resolveCategoryId(catId) {
    if (catId) return catId
    return await getOrCreateDebtCategory()
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    const amount = Number(form.original_amount) || 0
    const categoryId = await resolveCategoryId(form.category_id)

    const { data: newDebt } = await createDebt({
      name: form.name.trim(),
      original_amount: amount,
      current_balance: Number(form.current_balance) || 0,
      interest_rate: Number(form.interest_rate) || 0,
      min_payment: Number(form.min_payment) || 0,
      direction: form.direction,
      creditor: form.creditor || null,
      is_active: form.is_active,
      start_date: today(),
      notes: form.notes || null,
      category_id: categoryId,
      person_id: form.person_id || null,
    })

    if (form.registerTransaction && form.account_id && amount > 0 && newDebt) {
      const isOwed = form.direction === 'owed'
      await createTransaction({
        type: isOwed ? 'income' : 'expense',
        amount,
        account_id: form.account_id,
        debt_id: newDebt.id,
        category_id: categoryId,
        description: isOwed
          ? `Préstamo recibido: ${form.name.trim()}`
          : `Préstamo otorgado: ${form.name.trim()}`,
        date: today(),
      })
    }

    showToast('Deuda creada')
    setShowModal(false)
    setForm({ ...EMPTY_FORM })
    loadData()
  }

  function openEdit(debt, e) {
    e.stopPropagation()
    setEditForm({
      name: debt.name || '',
      original_amount: String(debt.original_amount || ''),
      current_balance: String(debt.current_balance || ''),
      interest_rate: String(debt.interest_rate || ''),
      min_payment: String(debt.min_payment || ''),
      direction: debt.direction || 'owed',
      creditor: debt.creditor || '',
      is_active: debt.is_active ?? true,
      notes: debt.notes || '',
      category_id: debt.category_id || '',
      person_id: debt.person_id || '',
    })
    setEditDebt(debt)
  }

  async function handleEditSave(e) {
    e.preventDefault()
    if (!editDebt || !editForm || !editForm.name.trim()) return

    const categoryId = await resolveCategoryId(editForm.category_id)
    const categoryChanged = categoryId !== editDebt.category_id

    await updateDebt(editDebt.id, {
      name: editForm.name.trim(),
      original_amount: Number(editForm.original_amount) || 0,
      current_balance: Number(editForm.current_balance) || 0,
      interest_rate: Number(editForm.interest_rate) || 0,
      min_payment: Number(editForm.min_payment) || 0,
      direction: editForm.direction,
      creditor: editForm.creditor || null,
      is_active: editForm.is_active,
      notes: editForm.notes || null,
      category_id: categoryId,
      person_id: editForm.person_id || null,
    })

    // Si la categoría cambió, actualizar transacciones vinculadas
    if (categoryChanged) {
      const { data: linkedTx } = await getTransactions({ debt_id: editDebt.id, limit: 500 })
      if (linkedTx?.length) {
        await Promise.all(linkedTx.map(tx => updateTransaction(tx.id, { category_id: categoryId })))
      }
    }

    showToast('Deuda actualizada')
    setEditDebt(null)
    setEditForm(null)
    loadData()
  }

  function DebtCard({ debt }) {
    const pctPaid = debt.original_amount > 0 ? ((debt.original_amount - debt.current_balance) / debt.original_amount) * 100 : 0
    return (
      <div className="w-full glass-card p-4 text-left relative">
        <button onClick={() => navigate(`/debts/${debt.id}`)} className="w-full text-left">
          <div className="flex items-center justify-between mb-2 pr-8">
            <p className="text-sm font-medium text-dark-100">{debt.name}</p>
            <span className={cn('mono text-sm', debt.direction === 'owed' ? 'text-danger' : 'text-emerald')}>
              {formatCurrency(debt.current_balance)}
            </span>
          </div>
          {debt.creditor && <p className="text-xs text-dark-500 mb-2">{debt.direction === 'owed' ? 'Debo a' : 'Me debe'}: {debt.creditor}</p>}
          <div className="h-1.5 bg-dark-700/50 rounded-full overflow-hidden">
            <div className="h-full bg-plat-500 rounded-full" style={{ width: `${pctPaid}%` }} />
          </div>
          <p className="text-[10px] text-dark-500 mt-1">{Math.round(pctPaid)}% pagado</p>
        </button>
        <button
          onClick={(e) => openEdit(debt, e)}
          className="absolute top-3 right-3 p-1.5 text-dark-600 hover:text-plat-500 transition-colors"
          title="Editar deuda"
        >
          <Pencil size={14} />
        </button>
      </div>
    )
  }

  function DebtFormFields({ data, setData, isEdit }) {
    return (
      <>
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Nombre</label>
          <input type="text" value={data.name} onChange={e => setData(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Crédito Bancolombia" className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" />
        </div>
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Dirección</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setData(f => ({ ...f, direction: 'owed' }))} className={cn('flex-1 py-2 text-sm rounded-xl border', data.direction === 'owed' ? 'border-danger text-danger bg-danger/10' : 'border-dark-700 text-dark-400')}>Yo debo</button>
            <button type="button" onClick={() => setData(f => ({ ...f, direction: 'receivable' }))} className={cn('flex-1 py-2 text-sm rounded-xl border', data.direction === 'receivable' ? 'border-emerald text-emerald bg-emerald/10' : 'border-dark-700 text-dark-400')}>Me deben</button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="block text-sm text-dark-400 mb-1.5">Monto original</label><input type="number" inputMode="numeric" value={data.original_amount} onChange={e => setData(f => ({ ...f, original_amount: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div><label className="block text-sm text-dark-400 mb-1.5">Saldo actual</label><input type="number" inputMode="numeric" value={data.current_balance} onChange={e => setData(f => ({ ...f, current_balance: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="block text-sm text-dark-400 mb-1.5">Tasa anual %</label><input type="number" step="0.1" value={data.interest_rate} onChange={e => setData(f => ({ ...f, interest_rate: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div><label className="block text-sm text-dark-400 mb-1.5">Pago mínimo</label><input type="number" inputMode="numeric" value={data.min_payment} onChange={e => setData(f => ({ ...f, min_payment: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" /></div>
        </div>
        <PersonaSearchInput
          personas={personas}
          selectedId={data.person_id}
          onChange={(id, name) => setData(f => ({ ...f, person_id: id, creditor: name || f.creditor }))}
          onCreatePersona={async (name) => {
            const { data: newP } = await createPersona({ name, icon: '👤' })
            if (newP) {
              const res = await getPersonas()
              setPersonas(res.data || [])
              return newP
            }
            return null
          }}
          label={data.direction === 'owed' ? 'Acreedor' : 'Deudor'}
        />
        <div>
          <label className="block text-sm text-dark-400 mb-2">Categoría (opcional)</label>
          <p className="text-xs text-dark-600 mb-2">Si no seleccionas, se usará "Deuda" por defecto</p>
          <CategoryPicker
            categories={categories}
            selectedId={data.category_id}
            onSelect={catId => setData(f => ({ ...f, category_id: catId }))}
            type="expense"
          />
        </div>
        {isEdit && (
          <label className="flex items-center gap-3 cursor-pointer">
            <div className="relative">
              <input type="checkbox" checked={data.is_active} onChange={e => setData(f => ({ ...f, is_active: e.target.checked }))} className="sr-only peer" />
              <div className="w-10 h-5 bg-dark-700 rounded-full peer-checked:bg-plat-500 transition-colors" />
              <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-dark-300 rounded-full peer-checked:translate-x-5 peer-checked:bg-dark-900 transition-transform" />
            </div>
            <span className="text-sm text-dark-300">Deuda activa</span>
          </label>
        )}
      </>
    )
  }

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/more')} className="text-dark-400 hover:text-dark-200 lg:hidden"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold flex-1">Deudas</h1>
        <button onClick={() => setShowModal(true)} className="p-2 bg-plat-500 rounded-xl text-dark-900"><Plus size={20} /></button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-dark-500">Debo</p>
          <p className="mono text-lg text-danger">{formatCurrency(totalOwed)}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-dark-500">Me deben</p>
          <p className="mono text-lg text-emerald">{formatCurrency(totalReceivable)}</p>
        </div>
      </div>

      {debts.length > 0 ? (
        <div className="space-y-5">
          {owed.length > 0 && <div><h3 className="text-xs text-dark-500 uppercase mb-2">Lo que debo</h3><div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">{owed.map(d => <DebtCard key={d.id} debt={d} />)}</div></div>}
          {receivable.length > 0 && <div><h3 className="text-xs text-dark-500 uppercase mb-2">Me deben</h3><div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">{receivable.map(d => <DebtCard key={d.id} debt={d} />)}</div></div>}
          {inactive.length > 0 && <div><h3 className="text-xs text-dark-500 uppercase mb-2">Inactivas</h3><div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">{inactive.map(d => <DebtCard key={d.id} debt={d} />)}</div></div>}
        </div>
      ) : (
        <EmptyState icon={Landmark} title="Sin deudas" description="Registra y gestiona tus deudas" actionLabel="Agregar deuda" onAction={() => setShowModal(true)} />
      )}

      {/* Modal crear deuda */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Nueva deuda">
        <form onSubmit={handleSave} className="space-y-4">
          <DebtFormFields data={form} setData={setForm} isEdit={false} />

          <label className="flex items-center gap-3 cursor-pointer">
            <div className="relative">
              <input
                type="checkbox"
                checked={form.registerTransaction}
                onChange={e => setForm(f => ({ ...f, registerTransaction: e.target.checked, account_id: e.target.checked ? f.account_id : '' }))}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-dark-700 rounded-full peer-checked:bg-plat-500 transition-colors" />
              <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-dark-300 rounded-full peer-checked:translate-x-5 peer-checked:bg-dark-900 transition-transform" />
            </div>
            <span className="text-sm text-dark-300">
              {form.direction === 'owed'
                ? 'Registrar ingreso en cuenta (recibí el dinero)'
                : 'Registrar gasto en cuenta (presté el dinero)'}
            </span>
          </label>

          {form.registerTransaction && (
            <AccountSelector
              accounts={accounts}
              selectedId={form.account_id}
              onChange={v => setForm(f => ({ ...f, account_id: v }))}
              label="¿A qué cuenta?"
            />
          )}

          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400">Crear deuda</button>
        </form>
      </Modal>

      {/* Modal editar deuda */}
      <Modal isOpen={!!editDebt} onClose={() => { setEditDebt(null); setEditForm(null) }} title="Editar deuda">
        {editDebt && editForm && (
          <form onSubmit={handleEditSave} className="space-y-4">
            <DebtFormFields data={editForm} setData={setEditForm} isEdit={true} />
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => { setEditDebt(null); setEditForm(null) }} className="py-2.5 text-sm text-dark-400 border border-dark-700 rounded-xl hover:bg-dark-800">Cancelar</button>
              <button type="submit" className="py-2.5 text-sm bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400">Guardar</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
