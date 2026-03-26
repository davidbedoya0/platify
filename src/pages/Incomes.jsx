import { useState, useEffect } from 'react'
import { Plus, DollarSign, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import AccountSelector from '../components/AccountSelector'
import CategoryPicker from '../components/CategoryPicker'
import SubcategoryPicker from '../components/SubcategoryPicker'
import PersonaPicker from '../components/PersonaPicker'
import { useToast } from '../components/Toast'
import { getIncomes, createIncome, updateIncome, deleteIncome, getCategories, getSubcategories, getAccounts, getPersonas, createTransaction } from '../lib/supabase'
import { formatCurrency, INCOME_TYPES, FREQUENCIES, today, cn } from '../lib/utils'

export default function Incomes() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [incomes, setIncomes] = useState([])
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [accounts, setAccounts] = useState([])
  const [personas, setPersonas] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({ name: '', amount: '', type: 'fixed', certainty: 'confirmed', category_id: null, subcategory_id: null, account_id: '', person_id: '', frequency: 'monthly', expected_date: '', start_date: today(), end_date: '', notes: '' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const [incRes, catRes, subRes, accRes, perRes] = await Promise.all([getIncomes(), getCategories(), getSubcategories(), getAccounts(), getPersonas()])
    setIncomes(incRes.data || [])
    setCategories(catRes.data || [])
    setSubcategories(subRes.data || [])
    setAccounts(accRes.data || [])
    setPersonas(perRes.data || [])
  }

  function openCreate() {
    setEditItem(null)
    setForm({ name: '', amount: '', type: 'fixed', certainty: 'confirmed', category_id: null, subcategory_id: null, account_id: accounts[0]?.id || '', person_id: '', frequency: 'monthly', expected_date: '', start_date: today(), end_date: '', notes: '' })
    setShowModal(true)
  }

  function openEdit(item) {
    setEditItem(item)
    setForm({ name: item.name, amount: String(item.amount), type: item.type, certainty: item.certainty, category_id: item.category_id, subcategory_id: item.subcategory_id || null, account_id: item.account_id || '', person_id: item.person_id || '', frequency: item.frequency || 'monthly', expected_date: item.expected_date || '', start_date: item.start_date || '', end_date: item.end_date || '', notes: item.notes || '' })
    setShowModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim() || !form.amount) return
    const payload = {
      name: form.name.trim(),
      amount: Number(form.amount),
      type: form.type,
      certainty: form.certainty,
      category_id: form.category_id || null,
      subcategory_id: form.subcategory_id || null,
      account_id: form.account_id || null,
      person_id: form.person_id || null,
      frequency: form.type === 'fixed' ? form.frequency : null,
      expected_date: form.type === 'expected' ? form.expected_date || null : null,
      start_date: form.type === 'fixed' ? form.start_date || null : null,
      end_date: form.type === 'fixed' ? form.end_date || null : null,
      notes: form.notes || null,
    }

    if (editItem) {
      await updateIncome(editItem.id, payload)
      showToast('Ingreso actualizado')
    } else {
      await createIncome(payload)
      // Si es ocasional, crear transacción
      if (form.type === 'occasional' && form.account_id) {
        await createTransaction({ amount: Number(form.amount), type: 'income', category_id: form.category_id || null, account_id: form.account_id, description: form.name, date: today() })
      }
      showToast('Ingreso registrado')
    }
    setShowModal(false)
    loadData()
  }

  async function handleDelete(id) {
    await deleteIncome(id)
    showToast('Ingreso eliminado')
    setShowModal(false)
    loadData()
  }

  const grouped = { fixed: incomes.filter(i => i.type === 'fixed'), expected: incomes.filter(i => i.type === 'expected'), occasional: incomes.filter(i => i.type === 'occasional') }

  function renderGroup(title, items) {
    if (!items.length) return null
    return (
      <div>
        <h3 className="text-xs text-dark-500 uppercase mb-2">{title}</h3>
        <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {items.map(inc => (
            <button key={inc.id} onClick={() => openEdit(inc)} className="w-full glass-card p-4 flex items-center gap-3 text-left">
              <span className="text-xl">{inc.category?.icon || '💰'}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-dark-100">{inc.name}</p>
                <p className="text-xs text-dark-500">
                  {INCOME_TYPES[inc.type]} · {inc.certainty === 'confirmed' ? 'Confirmado' : 'Planeado'}
                </p>
              </div>
              <span className="mono text-sm text-emerald">{formatCurrency(inc.amount)}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/more')} className="text-dark-400 hover:text-dark-200 lg:hidden"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold flex-1">Ingresos</h1>
        <button onClick={openCreate} className="p-2 bg-plat-500 rounded-xl text-dark-900"><Plus size={20} /></button>
      </div>

      {incomes.length > 0 ? (
        <div className="space-y-5">
          {renderGroup('Fijos', grouped.fixed)}
          {renderGroup('Previstos', grouped.expected)}
          {renderGroup('Ocasionales', grouped.occasional)}
        </div>
      ) : (
        <EmptyState icon={DollarSign} title="Sin ingresos" description="Registra tus fuentes de ingreso" actionLabel="Agregar ingreso" onAction={openCreate} />
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Editar ingreso' : 'Nuevo ingreso'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Nombre</label>
            <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Salario, Prima..." className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" />
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Monto</label>
            <input type="number" inputMode="numeric" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500" />
          </div>
          {/* Tipo de ingreso */}
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Tipo</label>
            <div className="flex gap-2">
              {Object.entries(INCOME_TYPES).map(([k, v]) => (
                <button key={k} type="button" onClick={() => setForm(f => ({ ...f, type: k }))}
                  className={cn('flex-1 py-2 text-sm rounded-xl border transition-colors', form.type === k ? 'border-plat-500 text-plat-500 bg-plat-500/10' : 'border-dark-700 text-dark-400')}>
                  {v}
                </button>
              ))}
            </div>
          </div>
          {/* Certeza */}
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Certeza</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setForm(f => ({ ...f, certainty: 'confirmed' }))}
                className={cn('flex-1 py-2 text-sm rounded-xl border', form.certainty === 'confirmed' ? 'border-emerald text-emerald bg-emerald/10' : 'border-dark-700 text-dark-400')}>
                Confirmado
              </button>
              <button type="button" onClick={() => setForm(f => ({ ...f, certainty: 'planned' }))}
                className={cn('flex-1 py-2 text-sm rounded-xl border', form.certainty === 'planned' ? 'border-warning text-warning bg-warning/10' : 'border-dark-700 text-dark-400')}>
                Planeado
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-2">Categoría</label>
            <CategoryPicker categories={categories} selectedId={form.category_id} onSelect={id => setForm(f => ({ ...f, category_id: id }))} type="income" />
          </div>
          <SubcategoryPicker subcategories={subcategories} selectedId={form.subcategory_id} onSelect={id => setForm(f => ({ ...f, subcategory_id: id }))} type="income" />
          <AccountSelector accounts={accounts} selectedId={form.account_id} onChange={v => setForm(f => ({ ...f, account_id: v }))} label="Cuenta" />
          <PersonaPicker personas={personas} selectedId={form.person_id} onChange={v => setForm(f => ({ ...f, person_id: v }))} label="Persona (opcional)" />
          {form.type === 'fixed' && (
            <>
              <div>
                <label className="block text-sm text-dark-400 mb-1.5">Frecuencia</label>
                <select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500">
                  {Object.entries(FREQUENCIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-dark-400 mb-1.5">Inicio</label>
                  <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-3 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" />
                </div>
                <div>
                  <label className="block text-sm text-dark-400 mb-1.5">Fin</label>
                  <input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-3 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" />
                </div>
              </div>
            </>
          )}
          {form.type === 'expected' && (
            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Fecha estimada</label>
              <input type="date" value={form.expected_date} onChange={e => setForm(f => ({ ...f, expected_date: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" />
            </div>
          )}
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400">{editItem ? 'Actualizar' : 'Guardar'}</button>
          {editItem && <button type="button" onClick={() => { if (confirm('¿Eliminar?')) handleDelete(editItem.id) }} className="w-full py-2.5 text-sm text-danger border border-danger/30 rounded-xl hover:bg-danger/10">Eliminar</button>}
        </form>
      </Modal>
    </div>
  )
}
