import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Wallet } from 'lucide-react'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { getAccounts, getAccountBalance, createAccount, updateAccount, deleteAccount } from '../lib/supabase'
import { formatCurrency, ACCOUNT_TYPES } from '../lib/utils'

export default function Accounts() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [accounts, setAccounts] = useState([])
  const [balances, setBalances] = useState({})
  const [showModal, setShowModal] = useState(false)
  const [editAccount, setEditAccount] = useState(null)
  const [form, setForm] = useState({ name: '', type: 'bank', initial_balance: '' })
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadAccounts() }, [])

  async function loadAccounts() {
    setLoading(true)
    const { data } = await getAccounts()
    const accs = data || []
    setAccounts(accs)

    const bals = {}
    for (const acc of accs) {
      const { data: bal } = await getAccountBalance(acc.id)
      bals[acc.id] = Number(bal || 0)
    }
    setBalances(bals)
    setLoading(false)
  }

  const totalBalance = Object.values(balances).reduce((s, v) => s + v, 0)

  function openCreate() {
    setEditAccount(null)
    setForm({ name: '', type: 'bank', initial_balance: '' })
    setShowModal(true)
  }

  function openEdit(acc) {
    setEditAccount(acc)
    setForm({ name: acc.name, type: acc.type, initial_balance: String(acc.initial_balance) })
    setShowModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    const payload = { name: form.name.trim(), type: form.type, initial_balance: Number(form.initial_balance) || 0 }

    if (editAccount) {
      await updateAccount(editAccount.id, payload)
      showToast('Cuenta actualizada')
    } else {
      await createAccount(payload)
      showToast('Cuenta creada')
    }
    setShowModal(false)
    loadAccounts()
  }

  async function handleDelete(id) {
    const { error } = await deleteAccount(id)
    if (error) {
      showToast('No se puede eliminar: tiene transacciones asociadas', 'error')
    } else {
      showToast('Cuenta eliminada')
      setShowModal(false)
      loadAccounts()
    }
  }

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Cuentas</h1>
        <button onClick={openCreate} className="p-2 bg-plat-500 rounded-xl text-dark-900">
          <Plus size={20} />
        </button>
      </div>

      {/* Balance total */}
      <div className="glass-card p-5 text-center">
        <p className="text-xs text-dark-500 mb-1">Balance total</p>
        <p className="mono text-2xl text-dark-100">{formatCurrency(totalBalance)}</p>
      </div>

      {/* Lista de cuentas */}
      {accounts.length > 0 ? (
        <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {accounts.map(acc => (
            <button
              key={acc.id}
              onClick={() => navigate(`/accounts/${acc.id}`)}
              className="w-full glass-card p-4 flex items-center gap-3 text-left hover:bg-dark-700/30 transition-colors"
            >
              <span className="text-2xl">{ACCOUNT_TYPES[acc.type]?.icon || '💰'}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-dark-100">{acc.name}</p>
                <p className="text-xs text-dark-500">{ACCOUNT_TYPES[acc.type]?.label}</p>
              </div>
              <span className="mono text-sm text-dark-200">{formatCurrency(balances[acc.id] || 0)}</span>
            </button>
          ))}
        </div>
      ) : (
        !loading && (
          <EmptyState
            icon={Wallet}
            title="Sin cuentas"
            description="Crea tu primera cuenta para empezar a registrar movimientos"
            actionLabel="Crear cuenta"
            onAction={openCreate}
          />
        )
      )}

      {/* Modal crear/editar */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editAccount ? 'Editar cuenta' : 'Nueva cuenta'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Nombre</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Ej: Bancolombia, Nequi..."
              className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
            />
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Tipo</label>
            <select
              value={form.type}
              onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
              className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
            >
              {Object.entries(ACCOUNT_TYPES).map(([k, v]) => (
                <option key={k} value={k}>{v.icon} {v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-dark-400 mb-1.5">Saldo inicial</label>
            <input
              type="number"
              inputMode="numeric"
              value={form.initial_balance}
              onChange={e => setForm(f => ({ ...f, initial_balance: e.target.value }))}
              placeholder="0"
              className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm mono text-dark-100 focus:outline-none focus:border-plat-500"
            />
          </div>
          <button type="submit" className="w-full py-3 bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400">
            {editAccount ? 'Actualizar' : 'Crear cuenta'}
          </button>
          {editAccount && (
            <button
              type="button"
              onClick={() => { if (confirm('¿Eliminar esta cuenta?')) handleDelete(editAccount.id) }}
              className="w-full py-2.5 text-sm text-danger border border-danger/30 rounded-xl hover:bg-danger/10"
            >
              Eliminar cuenta
            </button>
          )}
        </form>
      </Modal>
    </div>
  )
}
