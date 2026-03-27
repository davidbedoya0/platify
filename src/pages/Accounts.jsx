import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Wallet, Landmark, Smartphone, Banknote, CreditCard, PiggyBank } from 'lucide-react'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { getAccounts, getAccountBalance, createAccount, updateAccount, deleteAccount } from '../lib/supabase'
import { formatCurrency, ACCOUNT_TYPES } from '../lib/utils'

const ACCOUNT_ICONS = {
  bank: Landmark,
  digital: Smartphone,
  cash: Banknote,
  credit_card: CreditCard,
  savings: PiggyBank,
}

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

  function AccountIcon({ type, className = '' }) {
    const Icon = ACCOUNT_ICONS[type] || Wallet
    return <Icon size={20} className={className} />
  }

  return (
    <div className="px-4 lg:px-8 py-6 max-w-[1200px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-surface-50">Cuentas</h1>
        <button
          onClick={openCreate}
          className="btn-primary flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
        >
          <Plus size={18} />
          Nueva cuenta
        </button>
      </div>

      {/* Total Balance Card */}
      <div className="card p-6 text-center border border-white/[0.06]">
        <p className="text-xs text-surface-400 font-medium mb-1">Balance total</p>
        <p className="mono text-3xl font-semibold text-surface-50">{formatCurrency(totalBalance)}</p>
      </div>

      {/* Account List */}
      {accounts.length > 0 ? (
        <div>
          <h2 className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-3">Tus cuentas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {accounts.map(acc => (
              <button
                key={acc.id}
                onClick={() => navigate(`/app/accounts/${acc.id}`)}
                className="card p-4 flex items-center gap-3 text-left border border-white/[0.06] hover:border-brand-500/30 transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center shrink-0">
                  <AccountIcon type={acc.type} className="text-brand-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-surface-100 truncate">{acc.name}</p>
                  <p className="text-xs text-surface-400">{ACCOUNT_TYPES[acc.type]?.label}</p>
                </div>
                <span className="mono text-sm font-medium text-surface-200">{formatCurrency(balances[acc.id] || 0)}</span>
              </button>
            ))}
          </div>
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
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Nombre</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Ej: Bancolombia, Nequi..."
              className="input w-full"
            />
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Tipo</label>
            <select
              value={form.type}
              onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
              className="input w-full cursor-pointer"
            >
              {Object.entries(ACCOUNT_TYPES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-surface-400 font-medium block mb-1.5">Saldo inicial</label>
            <input
              type="number"
              inputMode="numeric"
              value={form.initial_balance}
              onChange={e => setForm(f => ({ ...f, initial_balance: e.target.value }))}
              placeholder="0"
              className="input w-full mono"
            />
          </div>
          <button type="submit" className="btn-primary w-full py-3 rounded-xl font-bold cursor-pointer">
            {editAccount ? 'Actualizar' : 'Crear cuenta'}
          </button>
          {editAccount && (
            <button
              type="button"
              onClick={() => { if (confirm('¿Eliminar esta cuenta?')) handleDelete(editAccount.id) }}
              className="w-full py-2.5 text-sm text-expense border border-expense/30 rounded-xl hover:bg-expense/10 transition-colors cursor-pointer"
            >
              Eliminar cuenta
            </button>
          )}
        </form>
      </Modal>
    </div>
  )
}
