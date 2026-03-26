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
    <div className="px-4 py-6 max-w-lg lg:max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/more')} className="text-dark-400 hover:text-dark-200 lg:hidden"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold">Configuración</h1>
      </div>

      {/* Categorías */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-semibold text-dark-300">Categorías de gasto</h2>
          <button onClick={openCreate} className="text-xs text-plat-500"><Plus size={14} className="inline" /> Nueva</button>
        </div>
        <div className="glass-card divide-y divide-dark-700/30">
          {expenseCats.map(cat => (
            <button key={cat.id} onClick={() => openEdit(cat)} className="w-full flex items-center gap-3 p-3 hover:bg-dark-700/30 text-left">
              <span className="text-lg" style={{ color: cat.color }}>{cat.icon}</span>
              <span className="text-sm text-dark-200 flex-1">{cat.name}</span>
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
            </button>
          ))}
        </div>

        <h2 className="text-sm font-semibold text-dark-300 pt-2">Categorías de ingreso</h2>
        <div className="glass-card divide-y divide-dark-700/30">
          {incomeCats.map(cat => (
            <button key={cat.id} onClick={() => openEdit(cat)} className="w-full flex items-center gap-3 p-3 hover:bg-dark-700/30 text-left">
              <span className="text-lg" style={{ color: cat.color }}>{cat.icon}</span>
              <span className="text-sm text-dark-200 flex-1">{cat.name}</span>
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
            </button>
          ))}
        </div>
      </div>

      {/* Subcategorías */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-semibold text-dark-300">Subcategorías de gasto</h2>
          <button onClick={openSubCreate} className="text-xs text-plat-500"><Plus size={14} className="inline" /> Nueva</button>
        </div>
        {expenseSubs.length > 0 ? (
          <div className="glass-card p-3 flex flex-wrap gap-2">
            {expenseSubs.map(sub => (
              <button key={sub.id} onClick={() => openSubEdit(sub)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dark-700/50 bg-dark-800/50 hover:border-dark-600 transition-colors">
                <span className="text-sm">{sub.icon}</span>
                <span className="text-xs text-dark-200">{sub.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-dark-600">Sin subcategorías de gasto. Ej: Restaurantes, Domicilio, Trabajo...</p>
        )}

        <h2 className="text-sm font-semibold text-dark-300 pt-2">Subcategorías de ingreso</h2>
        {incomeSubs.length > 0 ? (
          <div className="glass-card p-3 flex flex-wrap gap-2">
            {incomeSubs.map(sub => (
              <button key={sub.id} onClick={() => openSubEdit(sub)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dark-700/50 bg-dark-800/50 hover:border-dark-600 transition-colors">
                <span className="text-sm">{sub.icon}</span>
                <span className="text-xs text-dark-200">{sub.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-dark-600">Sin subcategorías de ingreso.</p>
        )}
      </div>

      {/* Exportar */}
      <div className="glass-card p-4">
        <button onClick={exportCSV} className="w-full flex items-center gap-3 text-left">
          <Download size={18} className="text-dark-400" />
          <div>
            <p className="text-sm text-dark-200">Exportar transacciones a CSV</p>
            <p className="text-xs text-dark-500">Descarga todas tus transacciones</p>
          </div>
        </button>
      </div>

      {/* Info */}
      <div className="text-center text-xs text-dark-600 pt-4">
        <p>Platify v1.0.0</p>
        <p>Finanzas personales en COP</p>
      </div>

      {/* Modal categoría */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editCat ? 'Editar categoría' : 'Nueva categoría'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className="block text-sm text-dark-400 mb-1.5">Nombre</label><input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Tipo</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setForm(f => ({ ...f, type: 'expense' }))} className={cn('flex-1 py-2 text-sm rounded-xl border', form.type === 'expense' ? 'border-danger text-danger bg-danger/10' : 'border-dark-700 text-dark-400')}>Gasto</button>
              <button type="button" onClick={() => setForm(f => ({ ...f, type: 'income' }))} className={cn('flex-1 py-2 text-sm rounded-xl border', form.type === 'income' ? 'border-emerald text-emerald bg-emerald/10' : 'border-dark-700 text-dark-400')}>Ingreso</button>
            </div>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-2">Emoji</label>
            <div className="flex flex-wrap gap-2">{EMOJI_LIST.map(e => (
              <button key={e} type="button" onClick={() => setForm(f => ({ ...f, icon: e }))} className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg ${form.icon === e ? 'bg-plat-500/20 ring-1 ring-plat-500' : 'bg-dark-800'}`}>{e}</button>
            ))}</div>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-2">Color</label>
            <div className="flex flex-wrap gap-2">{COLOR_LIST.map(c => (
              <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))} className={`w-8 h-8 rounded-full ${form.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-dark-800' : ''}`} style={{ backgroundColor: c }} />
            ))}</div>
          </div>
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl">{editCat ? 'Actualizar' : 'Crear'}</button>
          {editCat && <button type="button" onClick={() => { if (confirm('¿Eliminar categoría?')) handleDelete(editCat.id) }} className="w-full py-2.5 text-sm text-danger border border-danger/30 rounded-xl hover:bg-danger/10">Eliminar</button>}
        </form>
      </Modal>

      {/* Modal subcategoría */}
      <Modal isOpen={showSubModal} onClose={() => setShowSubModal(false)} title={editSub ? 'Editar subcategoría' : 'Nueva subcategoría'}>
        <form onSubmit={handleSubSave} className="space-y-4">
          <div><label className="block text-sm text-dark-400 mb-1.5">Nombre</label><input type="text" value={subForm.name} onChange={e => setSubForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Restaurantes, Trabajo, Social..." className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" /></div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Tipo</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setSubForm(f => ({ ...f, type: 'expense' }))} className={cn('flex-1 py-2 text-sm rounded-xl border', subForm.type === 'expense' ? 'border-danger text-danger bg-danger/10' : 'border-dark-700 text-dark-400')}>Gasto</button>
              <button type="button" onClick={() => setSubForm(f => ({ ...f, type: 'income' }))} className={cn('flex-1 py-2 text-sm rounded-xl border', subForm.type === 'income' ? 'border-emerald text-emerald bg-emerald/10' : 'border-dark-700 text-dark-400')}>Ingreso</button>
            </div>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-2">Emoji</label>
            <div className="flex flex-wrap gap-2">{SUB_EMOJI_LIST.map(e => (
              <button key={e} type="button" onClick={() => setSubForm(f => ({ ...f, icon: e }))} className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg ${subForm.icon === e ? 'bg-plat-500/20 ring-1 ring-plat-500' : 'bg-dark-800'}`}>{e}</button>
            ))}</div>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-2">Color</label>
            <div className="flex flex-wrap gap-2">{COLOR_LIST.map(c => (
              <button key={c} type="button" onClick={() => setSubForm(f => ({ ...f, color: c }))} className={`w-8 h-8 rounded-full ${subForm.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-dark-800' : ''}`} style={{ backgroundColor: c }} />
            ))}</div>
          </div>
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl">{editSub ? 'Actualizar' : 'Crear'}</button>
          {editSub && <button type="button" onClick={() => { if (confirm('¿Eliminar subcategoría?')) handleSubDelete(editSub.id) }} className="w-full py-2.5 text-sm text-danger border border-danger/30 rounded-xl hover:bg-danger/10">Eliminar</button>}
        </form>
      </Modal>
    </div>
  )
}
