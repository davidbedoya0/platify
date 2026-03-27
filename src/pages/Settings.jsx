import { useState, useEffect } from 'react'
import { ArrowLeft, Plus, Trash2, Download } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Modal from '../components/Modal'
import { useToast } from '../components/Toast'
import { getCategories, createCategory, updateCategory, deleteCategory, getSubcategories, createSubcategory, updateSubcategory, deleteSubcategory, getTransactions, getAccounts } from '../lib/supabase'
import { cn } from '../lib/utils'

const EMOJI_LIST = ['🍽️', '🚗', '🏠', '💡', '🏥', '🎬', '👕', '📚', '💻', '📦', '💰', '💼', '📈', '🎁', '🎮', '🐶', '✈️', '💊', '🏋️', '🎵', '☕', '🍺', '🛒']
const SUB_EMOJI_LIST = ['🏷️', '🍔', '🛵', '🏢', '🎉', '🍻', '🏠', '👔', '🎓', '🏖️', '🛍️', '💊', '🐕', '🎯', '🤝', '📱', '🧹', '☕', '🍕', '🚌', '⛽', '🎭', '💇']
const COLOR_LIST = ['#f97316', '#3b82f6', '#8b5cf6', '#eab308', '#ef4444', '#ec4899', '#14b8a6', '#6366f1', '#06b6d4', '#64748b', '#22c55e', '#10b981', '#f59e0b']

export default function Settings() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editCat, setEditCat] = useState(null)
  const [form, setForm] = useState({ name: '', type: 'expense', icon: '📦', color: '#64748b' })

  // Subcategory modal state
  const [showSubModal, setShowSubModal] = useState(false)
  const [editSub, setEditSub] = useState(null)
  const [subForm, setSubForm] = useState({ name: '', type: 'expense', icon: '🏷️', color: '#64748b' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const [catRes, subRes] = await Promise.all([getCategories(), getSubcategories()])
    setCategories(catRes.data || [])
    setSubcategories(subRes.data || [])
  }

  // ── Category CRUD ──
  function openCreate() {
    setEditCat(null)
    setForm({ name: '', type: 'expense', icon: '📦', color: '#64748b' })
    setShowModal(true)
  }

  function openEdit(cat) {
    setEditCat(cat)
    setForm({ name: cat.name, type: cat.type, icon: cat.icon, color: cat.color })
    setShowModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    if (editCat) {
      await updateCategory(editCat.id, form)
      showToast('Categoría actualizada')
    } else {
      await createCategory(form)
      showToast('Categoría creada')
    }
    setShowModal(false)
    loadData()
  }

  async function handleDelete(id) {
    const { error } = await deleteCategory(id)
    if (error) {
      showToast('No se puede eliminar: en uso por transacciones', 'error')
    } else {
      showToast('Categoría eliminada')
      setShowModal(false)
      loadData()
    }
  }

  // ── Subcategory CRUD ──
  function openSubCreate() {
    setEditSub(null)
    setSubForm({ name: '', type: 'expense', icon: '🏷️', color: '#64748b' })
    setShowSubModal(true)
  }

  function openSubEdit(sub) {
    setEditSub(sub)
    setSubForm({ name: sub.name, type: sub.type, icon: sub.icon, color: sub.color })
    setShowSubModal(true)
  }

  async function handleSubSave(e) {
    e.preventDefault()
    if (!subForm.name.trim()) return
    if (editSub) {
      await updateSubcategory(editSub.id, subForm)
      showToast('Subcategoría actualizada')
    } else {
      await createSubcategory(subForm)
      showToast('Subcategoría creada')
    }
    setShowSubModal(false)
    loadData()
  }

  async function handleSubDelete(id) {
    const { error } = await deleteSubcategory(id)
    if (error) {
      showToast('No se puede eliminar: en uso por transacciones', 'error')
    } else {
      showToast('Subcategoría eliminada')
      setShowSubModal(false)
      loadData()
    }
  }

  // ── Export ──
  async function exportCSV() {
    const [txRes, accRes] = await Promise.all([getTransactions({ limit: 10000 }), getAccounts()])
    const txs = txRes.data || []
    if (!txs.length) { showToast('No hay datos para exportar', 'info'); return }

    const headers = 'Fecha,Tipo,Monto,Categoría,Subcategoría,Cuenta,Descripción\n'
    const rows = txs.map(t =>
      `${t.date},${t.type},${t.amount},"${t.category?.name || ''}","${t.subcategory?.name || ''}","${t.account?.name || ''}","${t.description || ''}"`
    ).join('\n')

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `platify-export-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    showToast('CSV exportado')
  }

  const expenseCats = categories.filter(c => c.type === 'expense')
  const incomeCats = categories.filter(c => c.type === 'income')
  const expenseSubs = subcategories.filter(c => c.type === 'expense')
  const incomeSubs = subcategories.filter(c => c.type === 'income')

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[800px] mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-surface-400 hover:text-surface-200 cursor-pointer lg:hidden"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold">Configuración</h1>
      </div>

      {/* Categorías */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider">Categorías de gasto</h2>
          <button onClick={openCreate} className="text-xs text-brand-500 cursor-pointer"><Plus size={14} className="inline" /> Nueva</button>
        </div>
        <div className="card divide-y divide-white/[0.06]">
          {expenseCats.map(cat => (
            <button key={cat.id} onClick={() => openEdit(cat)} className="w-full flex items-center gap-3 p-3 hover:bg-surface-800/30 text-left cursor-pointer">
              <span className="text-lg" style={{ color: cat.color }}>{cat.icon}</span>
              <span className="text-sm text-surface-200 flex-1">{cat.name}</span>
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
            </button>
          ))}
        </div>

        <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider pt-2">Categorías de ingreso</h2>
        <div className="card divide-y divide-white/[0.06]">
          {incomeCats.map(cat => (
            <button key={cat.id} onClick={() => openEdit(cat)} className="w-full flex items-center gap-3 p-3 hover:bg-surface-800/30 text-left cursor-pointer">
              <span className="text-lg" style={{ color: cat.color }}>{cat.icon}</span>
              <span className="text-sm text-surface-200 flex-1">{cat.name}</span>
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
            </button>
          ))}
        </div>
      </div>

      {/* Subcategorías */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider">Subcategorías de gasto</h2>
          <button onClick={openSubCreate} className="text-xs text-brand-500 cursor-pointer"><Plus size={14} className="inline" /> Nueva</button>
        </div>
        {expenseSubs.length > 0 ? (
          <div className="card p-3 flex flex-wrap gap-2">
            {expenseSubs.map(sub => (
              <button key={sub.id} onClick={() => openSubEdit(sub)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/[0.06] bg-surface-800/50 hover:border-white/[0.08] transition-colors cursor-pointer">
                <span className="text-sm">{sub.icon}</span>
                <span className="text-xs text-surface-200">{sub.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-surface-600">Sin subcategorías de gasto. Ej: Restaurantes, Domicilio, Trabajo...</p>
        )}

        <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider pt-2">Subcategorías de ingreso</h2>
        {incomeSubs.length > 0 ? (
          <div className="card p-3 flex flex-wrap gap-2">
            {incomeSubs.map(sub => (
              <button key={sub.id} onClick={() => openSubEdit(sub)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/[0.06] bg-surface-800/50 hover:border-white/[0.08] transition-colors cursor-pointer">
                <span className="text-sm">{sub.icon}</span>
                <span className="text-xs text-surface-200">{sub.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-surface-600">Sin subcategorías de ingreso.</p>
        )}
      </div>

      {/* Exportar */}
      <div className="card p-4">
        <button onClick={exportCSV} className="w-full flex items-center gap-3 text-left cursor-pointer">
          <Download size={18} className="text-surface-400" />
          <div>
            <p className="text-sm text-surface-200">Exportar transacciones a CSV</p>
            <p className="text-xs text-surface-500">Descarga todas tus transacciones</p>
          </div>
        </button>
      </div>

      {/* Info */}
      <div className="text-center text-xs text-surface-600 pt-4">
        <p>Platify v1.0.0</p>
        <p>Finanzas personales en COP</p>
      </div>

      {/* Modal categoría */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editCat ? 'Editar categoría' : 'Nueva categoría'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Nombre</label>
            <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Tipo</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setForm(f => ({ ...f, type: 'expense' }))} className={cn('flex-1 py-2 text-sm rounded-lg border cursor-pointer', form.type === 'expense' ? 'border-expense text-expense bg-expense/10' : 'border-white/[0.06] text-surface-400')}>Gasto</button>
              <button type="button" onClick={() => setForm(f => ({ ...f, type: 'income' }))} className={cn('flex-1 py-2 text-sm rounded-lg border cursor-pointer', form.type === 'income' ? 'border-income text-income bg-income/10' : 'border-white/[0.06] text-surface-400')}>Ingreso</button>
            </div>
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-2">Emoji</label>
            <div className="flex flex-wrap gap-2">{EMOJI_LIST.map(e => (
              <button key={e} type="button" onClick={() => setForm(f => ({ ...f, icon: e }))} className={cn('w-9 h-9 rounded-lg flex items-center justify-center text-lg cursor-pointer', form.icon === e ? 'bg-brand-500/20 ring-1 ring-brand-500' : 'bg-surface-800')}>{e}</button>
            ))}</div>
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-2">Color</label>
            <div className="flex flex-wrap gap-2">{COLOR_LIST.map(c => (
              <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))} className={cn('w-8 h-8 rounded-full cursor-pointer', form.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-800' : '')} style={{ backgroundColor: c }} />
            ))}</div>
          </div>
          <button type="submit" className="btn-primary w-full cursor-pointer">{editCat ? 'Actualizar' : 'Crear'}</button>
          {editCat && <button type="button" onClick={() => { if (confirm('¿Eliminar categoría?')) handleDelete(editCat.id) }} className="w-full py-2.5 text-sm text-expense border border-expense/30 rounded-lg hover:bg-expense/10 cursor-pointer">Eliminar</button>}
        </form>
      </Modal>

      {/* Modal subcategoría */}
      <Modal isOpen={showSubModal} onClose={() => setShowSubModal(false)} title={editSub ? 'Editar subcategoría' : 'Nueva subcategoría'}>
        <form onSubmit={handleSubSave} className="space-y-4">
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Nombre</label>
            <input type="text" value={subForm.name} onChange={e => setSubForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Restaurantes, Trabajo, Social..." className="input" />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Tipo</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setSubForm(f => ({ ...f, type: 'expense' }))} className={cn('flex-1 py-2 text-sm rounded-lg border cursor-pointer', subForm.type === 'expense' ? 'border-expense text-expense bg-expense/10' : 'border-white/[0.06] text-surface-400')}>Gasto</button>
              <button type="button" onClick={() => setSubForm(f => ({ ...f, type: 'income' }))} className={cn('flex-1 py-2 text-sm rounded-lg border cursor-pointer', subForm.type === 'income' ? 'border-income text-income bg-income/10' : 'border-white/[0.06] text-surface-400')}>Ingreso</button>
            </div>
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-2">Emoji</label>
            <div className="flex flex-wrap gap-2">{SUB_EMOJI_LIST.map(e => (
              <button key={e} type="button" onClick={() => setSubForm(f => ({ ...f, icon: e }))} className={cn('w-9 h-9 rounded-lg flex items-center justify-center text-lg cursor-pointer', subForm.icon === e ? 'bg-brand-500/20 ring-1 ring-brand-500' : 'bg-surface-800')}>{e}</button>
            ))}</div>
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-2">Color</label>
            <div className="flex flex-wrap gap-2">{COLOR_LIST.map(c => (
              <button key={c} type="button" onClick={() => setSubForm(f => ({ ...f, color: c }))} className={cn('w-8 h-8 rounded-full cursor-pointer', subForm.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-800' : '')} style={{ backgroundColor: c }} />
            ))}</div>
          </div>
          <button type="submit" className="btn-primary w-full cursor-pointer">{editSub ? 'Actualizar' : 'Crear'}</button>
          {editSub && <button type="button" onClick={() => { if (confirm('¿Eliminar subcategoría?')) handleSubDelete(editSub.id) }} className="w-full py-2.5 text-sm text-expense border border-expense/30 rounded-lg hover:bg-expense/10 cursor-pointer">Eliminar</button>}
        </form>
      </Modal>
    </div>
  )
}
