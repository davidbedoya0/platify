import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Users, ArrowLeft, Pencil } from 'lucide-react'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { getPersonas, createPersona, updatePersona, getDebts } from '../lib/supabase'
import { formatCurrency, PERSONA_ICONS, cn } from '../lib/utils'

const EMPTY_FORM = { name: '', phone: '', email: '', notes: '', icon: '👤', color: '#6366f1' }

export default function Personas() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [personas, setPersonas] = useState([])
  const [debts, setDebts] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [editItem, setEditItem] = useState(null)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const [pRes, dRes] = await Promise.all([getPersonas(), getDebts()])
    setPersonas(pRes.data || [])
    setDebts(dRes.data || [])
  }

  function getBalance(personId) {
    const personDebts = debts.filter(d => d.person_id === personId && d.is_active)
    let balance = 0
    personDebts.forEach(d => {
      if (d.direction === 'receivable') balance += Number(d.current_balance)
      else if (d.direction === 'owed') balance -= Number(d.current_balance)
    })
    return balance
  }

  function openCreate() {
    setEditItem(null)
    setForm({ ...EMPTY_FORM })
    setShowModal(true)
  }

  function openEdit(persona, e) {
    e.stopPropagation()
    setEditItem(persona)
    setForm({
      name: persona.name || '',
      phone: persona.phone || '',
      email: persona.email || '',
      notes: persona.notes || '',
      icon: persona.icon || '👤',
      color: persona.color || '#6366f1',
    })
    setShowModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    const payload = {
      name: form.name.trim(),
      phone: form.phone || null,
      email: form.email || null,
      notes: form.notes || null,
      icon: form.icon,
      color: form.color,
    }

    if (editItem) {
      await updatePersona(editItem.id, payload)
      showToast('Persona actualizada')
    } else {
      await createPersona(payload)
      showToast('Persona creada')
    }
    setShowModal(false)
    loadData()
  }

  const totalAFavor = personas.reduce((s, p) => {
    const b = getBalance(p.id)
    return s + (b > 0 ? b : 0)
  }, 0)
  const totalEnContra = personas.reduce((s, p) => {
    const b = getBalance(p.id)
    return s + (b < 0 ? Math.abs(b) : 0)
  }, 0)

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/more')} className="text-dark-400 hover:text-dark-200 lg:hidden"><ArrowLeft size={18} /></button>
        <h1 className="text-xl font-bold flex-1">Personas</h1>
        <button onClick={openCreate} className="p-2 bg-plat-500 rounded-xl text-dark-900"><Plus size={20} /></button>
      </div>

      {personas.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="glass-card p-4 text-center">
            <p className="text-xs text-dark-500">Me deben</p>
            <p className="mono text-lg text-emerald">{formatCurrency(totalAFavor)}</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-xs text-dark-500">Debo</p>
            <p className="mono text-lg text-danger">{formatCurrency(totalEnContra)}</p>
          </div>
        </div>
      )}

      {personas.length > 0 ? (
        <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {personas.map(persona => {
            const balance = getBalance(persona.id)
            return (
              <div key={persona.id} className="w-full glass-card p-4 text-left relative">
                <button onClick={() => navigate(`/personas/${persona.id}`)} className="w-full text-left flex items-center gap-3 pr-8">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                    style={{ backgroundColor: (persona.color || '#6366f1') + '20' }}
                  >
                    {persona.icon || '👤'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-dark-100 truncate">{persona.name}</p>
                    {(persona.phone || persona.email) && (
                      <p className="text-xs text-dark-500 truncate">{persona.phone || persona.email}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    {balance !== 0 ? (
                      <>
                        <p className={cn('mono text-sm', balance > 0 ? 'text-emerald' : 'text-danger')}>
                          {formatCurrency(Math.abs(balance))}
                        </p>
                        <p className="text-[10px] text-dark-500">{balance > 0 ? 'A favor' : 'En contra'}</p>
                      </>
                    ) : (
                      <p className="text-xs text-dark-600">Saldado</p>
                    )}
                  </div>
                </button>
                <button
                  onClick={(e) => openEdit(persona, e)}
                  className="absolute top-3 right-3 p-1.5 text-dark-600 hover:text-plat-500 transition-colors"
                  title="Editar persona"
                >
                  <Pencil size={14} />
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={Users} title="Sin personas" description="Registra personas para rastrear relaciones financieras" actionLabel="Agregar persona" onAction={openCreate} />
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Editar persona' : 'Nueva persona'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Nombre</label>
            <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Juan, Bancolombia..." className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" />
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-2">Icono</label>
            <div className="flex gap-2 flex-wrap">
              {PERSONA_ICONS.map(icon => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, icon }))}
                  className={cn(
                    'w-10 h-10 rounded-xl text-lg flex items-center justify-center transition-colors',
                    form.icon === icon ? 'bg-plat-500/20 ring-2 ring-plat-500' : 'bg-dark-800 hover:bg-dark-700'
                  )}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Telefono</label>
              <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Opcional" className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" />
            </div>
            <div>
              <label className="block text-sm text-dark-400 mb-1.5">Email</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="Opcional" className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Notas</label>
            <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Contexto de la relacion..." rows={2} className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500 resize-none" />
          </div>
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400">{editItem ? 'Actualizar' : 'Crear'}</button>
        </form>
      </Modal>
    </div>
  )
}
