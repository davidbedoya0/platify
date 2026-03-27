import { useState, useEffect } from 'react'
import { Plus, Receipt, ArrowLeft, CheckCircle, Link, FileCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import AccountSelector from '../components/AccountSelector'
import CategoryPicker from '../components/CategoryPicker'
import SubcategoryPicker from '../components/SubcategoryPicker'
import PersonaPicker from '../components/PersonaPicker'
import { useToast } from '../components/Toast'
import { getFixedExpenses, createFixedExpense, updateFixedExpense, deleteFixedExpense, getCategories, getSubcategories, getAccounts, getPersonas, getTransactions, createTransaction, updateTransaction } from '../lib/supabase'
import { formatCurrency, formatDateLong, FREQUENCIES, today, cn } from '../lib/utils'

function getMonthRange() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return { from: `${y}-${m}-01`, to: `${y}-${m}-${new Date(y, now.getMonth() + 1, 0).getDate()}` }
}

export default function FixedExpenses() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [expenses, setExpenses] = useState([])
  const [categories, setCategories] = useState([])
  const [accounts, setAccounts] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [personas, setPersonas] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({ name: '', amount: '', category_id: null, subcategory_id: null, account_id: '', person_id: '', frequency: 'monthly', start_date: today(), end_date: '', is_active: true, notes: '' })

  // Register state
  const [paidMap, setPaidMap] = useState({}) // { fixed_expense_id: true }
  const [registerItem, setRegisterItem] = useState(null)
  const [registerMode, setRegisterMode] = useState(null) // 'create' | 'link' | 'mark'
  const [regForm, setRegForm] = useState({ amount: '', account_id: '', date: today(), description: '' })
  const [linkableTx, setLinkableTx] = useState([])
  const [loadingLink, setLoadingLink] = useState(false)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const { from, to } = getMonthRange()
    const [expRes, catRes, subRes, accRes, perRes, txRes] = await Promise.all([
      getFixedExpenses(), getCategories(), getSubcategories(), getAccounts(), getPersonas(),
      getTransactions({ date_from: from, date_to: to, type: 'expense', limit: 500 })
    ])
    setExpenses(expRes.data || [])
    setCategories(catRes.data || [])
    setSubcategories(subRes.data || [])
    setAccounts(accRes.data || [])
    setPersonas(perRes.data || [])

    // Build paid map from transactions that have fixed_expense_id
    const map = {}
    ;(txRes.data || []).forEach(tx => {
      if (tx.fixed_expense_id) map[tx.fixed_expense_id] = true
    })
    setPaidMap(map)
  }

  // Clasificar gastos
  const todayStr = today()
  const vigentes = expenses.filter(e => e.is_active && e.start_date <= todayStr && (!e.end_date || e.end_date >= todayStr))
  const futuros = expenses.filter(e => e.is_active && e.start_date > todayStr)
  const vencidos = expenses.filter(e => !e.is_active || (e.end_date && e.end_date < todayStr))

  const totalMensual = vigentes.reduce((s, e) => s + Number(e.amount), 0)

  function openCreate() {
    setEditItem(null)
    setForm({ name: '', amount: '', category_id: null, subcategory_id: null, account_id: accounts[0]?.id || '', person_id: '', frequency: 'monthly', start_date: today(), end_date: '', is_active: true, notes: '' })
    setShowModal(true)
  }

  function openEdit(item) {
    setEditItem(item)
    setForm({ name: item.name, amount: String(item.amount), category_id: item.category_id, subcategory_id: item.subcategory_id || null, account_id: item.account_id || '', person_id: item.person_id || '', frequency: item.frequency, start_date: item.start_date, end_date: item.end_date || '', is_active: item.is_active, notes: item.notes || '' })
    setShowModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim() || !form.amount) return
    const payload = { ...form, amount: Number(form.amount), end_date: form.end_date || null, account_id: form.account_id || null, subcategory_id: form.subcategory_id || null, person_id: form.person_id || null, notes: form.notes || null }

    if (editItem) {
      await updateFixedExpense(editItem.id, payload)
      showToast('Gasto fijo actualizado')
    } else {
      await createFixedExpense(payload)
      showToast('Gasto fijo creado')
    }
    setShowModal(false)
    loadData()
  }

  async function handleDelete(id) {
    await deleteFixedExpense(id)
    showToast('Gasto fijo eliminado')
    setShowModal(false)
    loadData()
  }

  // ── Register flow ──

  function openRegister(e, exp) {
    e.stopPropagation()
    setRegisterItem(exp)
    setRegisterMode(null)
    setRegForm({ amount: String(exp.amount), account_id: exp.account_id || accounts[0]?.id || '', date: today(), description: `Pago: ${exp.name}` })
    setLinkableTx([])
  }

  function closeRegister() {
    setRegisterItem(null)
    setRegisterMode(null)
  }

  async function selectMode(mode) {
    setRegisterMode(mode)
    if (mode === 'link') {
      setLoadingLink(true)
      const { from, to } = getMonthRange()
      const res = await getTransactions({ type: 'expense', date_from: from, date_to: to, limit: 200 })
      // Show only transactions without a fixed_expense_id already
      const available = (res.data || []).filter(tx => !tx.fixed_expense_id)
      setLinkableTx(available)
      setLoadingLink(false)
    }
  }

  async function handleRegisterCreate(e) {
    e.preventDefault()
    const amount = Number(regForm.amount)
    if (!amount) return
    await createTransaction({
      type: 'expense',
      amount,
      account_id: regForm.account_id || null,
      category_id: registerItem.category_id || null,
      subcategory_id: registerItem.subcategory_id || null,
      person_id: registerItem.person_id || null,
      fixed_expense_id: registerItem.id,
      description: regForm.description || `Pago: ${registerItem.name}`,
      date: regForm.date,
    })
    showToast('Transacción creada')
    closeRegister()
    loadData()
  }

  async function handleLinkTx(tx) {
    await updateTransaction(tx.id, { fixed_expense_id: registerItem.id })
    showToast('Transacción vinculada')
    closeRegister()
    loadData()
  }

  async function handleMarkPaid() {
    await createTransaction({
      type: 'expense',
      amount: Number(registerItem.amount),
      account_id: null,
      category_id: registerItem.category_id || null,
      subcategory_id: registerItem.subcategory_id || null,
      person_id: registerItem.person_id || null,
      fixed_expense_id: registerItem.id,
      description: `Pagado: ${registerItem.name} (sin cuenta)`,
      date: today(),
    })
    showToast('Marcado como pagado')
    closeRegister()
    loadData()
  }

  function renderGroup(title, items) {
    if (!items.length) return null
    return (
      <div>
        <h3 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-3">{title}</h3>
        <div className="space-y-2 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-3 lg:space-y-0">
          {items.map(exp => {
            const isPaid = paidMap[exp.id]
            return (
              <div key={exp.id} className="w-full card p-4 flex items-center gap-3">
                <button onClick={() => openEdit(exp)} className="flex items-center gap-3 flex-1 text-left min-w-0 cursor-pointer">
                  <span className="text-xl">{exp.category?.icon || '---'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-surface-100 truncate">{exp.name}</p>
                      {isPaid && <span className="text-[10px] bg-income/15 text-income px-1.5 py-0.5 rounded-full shrink-0">Pagado</span>}
                    </div>
                    <p className="text-xs text-surface-400">{FREQUENCIES[exp.frequency]} · {exp.account?.name || 'Sin cuenta'}</p>
                  </div>
                  <span className="mono text-sm text-expense shrink-0">{formatCurrency(exp.amount)}</span>
                </button>
                {exp.is_active && !isPaid && (
                  <button
                    onClick={e => openRegister(e, exp)}
                    className="p-2 text-brand-500 hover:bg-brand-500/10 rounded-lg shrink-0 cursor-pointer"
                    title="Registrar pago"
                  >
                    <FileCheck size={18} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-surface-400 hover:text-surface-200 lg:hidden cursor-pointer"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold flex-1">Gastos fijos</h1>
        <button onClick={openCreate} className="btn-primary p-2 rounded-xl cursor-pointer"><Plus size={20} /></button>
      </div>

      {/* Total mensual */}
      <div className="card p-4 text-center">
        <p className="text-xs font-medium text-surface-400">Costo mensual de existir</p>
        <p className="mono text-xl text-expense">{formatCurrency(totalMensual)}</p>
      </div>

      {expenses.length > 0 ? (
        <div className="space-y-5">
          {renderGroup('Vigentes', vigentes)}
          {renderGroup('Futuros', futuros)}
          {renderGroup('Vencidos', vencidos)}
        </div>
      ) : (
        <EmptyState icon={Receipt} title="Sin gastos fijos" description="Registra tus gastos recurrentes" actionLabel="Crear gasto fijo" onAction={openCreate} />
      )}

      {/* Modal crear/editar */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Editar gasto fijo' : 'Nuevo gasto fijo'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Nombre</label>
            <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Arriendo, Netflix..." className="input w-full" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Monto</label>
            <input type="number" inputMode="numeric" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" className="input w-full mono" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-2">Categoría</label>
            <CategoryPicker categories={categories} selectedId={form.category_id} onSelect={id => setForm(f => ({ ...f, category_id: id }))} type="expense" />
          </div>
          <SubcategoryPicker subcategories={subcategories} selectedId={form.subcategory_id} onSelect={id => setForm(f => ({ ...f, subcategory_id: id }))} type="expense" />
          <AccountSelector accounts={accounts} selectedId={form.account_id} onChange={v => setForm(f => ({ ...f, account_id: v }))} label="Cuenta" />
          <PersonaPicker personas={personas} selectedId={form.person_id} onChange={v => setForm(f => ({ ...f, person_id: v }))} label="Persona (opcional)" />
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Frecuencia</label>
            <select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))} className="input w-full">
              {Object.entries(FREQUENCIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Inicio</label>
              <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} className="input w-full" />
            </div>
            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Fin (opcional)</label>
              <input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} className="input w-full" />
            </div>
          </div>
          <button type="submit" className="btn-primary w-full cursor-pointer">{editItem ? 'Actualizar' : 'Crear'}</button>
          {editItem && <button type="button" onClick={() => { if (confirm('¿Eliminar?')) handleDelete(editItem.id) }} className="w-full py-2.5 text-sm text-expense border border-expense/30 rounded-xl hover:bg-expense/10 cursor-pointer">Eliminar</button>}
        </form>
      </Modal>

      {/* Modal registrar */}
      <Modal isOpen={!!registerItem} onClose={closeRegister} title={`Registrar: ${registerItem?.name || ''}`}>
        {registerItem && !registerMode && (
          <div className="space-y-3">
            <p className="text-sm text-surface-400 text-center mb-2">
              {formatCurrency(registerItem.amount)} · {FREQUENCIES[registerItem.frequency]}
            </p>
            <button onClick={() => selectMode('create')} className="w-full card p-4 flex items-center gap-3 text-left hover:bg-surface-800/50 transition-colors cursor-pointer">
              <Plus size={20} className="text-brand-500 shrink-0" />
              <div>
                <p className="text-sm font-medium text-surface-100">Nueva transacción</p>
                <p className="text-xs text-surface-400">Crear un gasto con datos pre-llenados</p>
              </div>
            </button>
            <button onClick={() => selectMode('link')} className="w-full card p-4 flex items-center gap-3 text-left hover:bg-surface-800/50 transition-colors cursor-pointer">
              <Link size={20} className="text-brand-500 shrink-0" />
              <div>
                <p className="text-sm font-medium text-surface-100">Vincular existente</p>
                <p className="text-xs text-surface-400">Asociar una transacción ya registrada</p>
              </div>
            </button>
            <button onClick={() => selectMode('mark')} className="w-full card p-4 flex items-center gap-3 text-left hover:bg-surface-800/50 transition-colors cursor-pointer">
              <CheckCircle size={20} className="text-brand-500 shrink-0" />
              <div>
                <p className="text-sm font-medium text-surface-100">Solo marcar como pagado</p>
                <p className="text-xs text-surface-400">Registrar sin afectar el balance de cuentas</p>
              </div>
            </button>
          </div>
        )}

        {/* Create new transaction */}
        {registerItem && registerMode === 'create' && (
          <form onSubmit={handleRegisterCreate} className="space-y-4">
            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Monto</label>
              <input type="number" inputMode="numeric" value={regForm.amount} onChange={e => setRegForm(f => ({ ...f, amount: e.target.value }))} className="input w-full mono" />
            </div>
            <AccountSelector accounts={accounts} selectedId={regForm.account_id} onChange={v => setRegForm(f => ({ ...f, account_id: v }))} label="Cuenta" />
            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Descripción</label>
              <input type="text" value={regForm.description} onChange={e => setRegForm(f => ({ ...f, description: e.target.value }))} className="input w-full" />
            </div>
            <div>
              <label className="text-xs text-surface-400 font-medium block mb-1.5">Fecha</label>
              <input type="date" value={regForm.date} onChange={e => setRegForm(f => ({ ...f, date: e.target.value }))} className="input w-full" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setRegisterMode(null)} className="btn-secondary cursor-pointer">Volver</button>
              <button type="submit" className="btn-primary cursor-pointer">Registrar</button>
            </div>
          </form>
        )}

        {/* Link existing transaction */}
        {registerItem && registerMode === 'link' && (
          <div className="space-y-3">
            <button onClick={() => setRegisterMode(null)} className="text-xs text-surface-400 hover:text-surface-200 cursor-pointer">← Volver</button>
            <p className="text-xs text-surface-400">Selecciona una transacción de este mes para vincularla:</p>
            {loadingLink ? (
              <p className="text-sm text-surface-400 text-center py-4">Cargando...</p>
            ) : linkableTx.length > 0 ? (
              <div className="max-h-64 overflow-y-auto space-y-1">
                {linkableTx.map(tx => (
                  <button key={tx.id} onClick={() => handleLinkTx(tx)} className="w-full p-3 flex items-center justify-between text-left rounded-xl hover:bg-surface-800/50 transition-colors cursor-pointer">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-surface-200 truncate">{tx.description || tx.category?.name || 'Sin descripción'}</p>
                      <p className="text-xs text-surface-400">{formatDateLong(tx.date)} · {tx.account?.name || 'Sin cuenta'}</p>
                    </div>
                    <span className="mono text-sm text-expense shrink-0 ml-2">{formatCurrency(tx.amount)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-surface-400 text-center py-4">No hay transacciones disponibles para vincular</p>
            )}
          </div>
        )}

        {/* Mark as paid */}
        {registerItem && registerMode === 'mark' && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-surface-400">
              Se registrará como pagado sin afectar el balance de ninguna cuenta.
            </p>
            <p className="mono text-xl text-expense">{formatCurrency(registerItem.amount)}</p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setRegisterMode(null)} className="btn-secondary cursor-pointer">Volver</button>
              <button onClick={handleMarkPaid} className="btn-primary cursor-pointer">Confirmar</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
