import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeftRight } from 'lucide-react'
import CategoryPicker from '../components/CategoryPicker'
import SubcategoryPicker from '../components/SubcategoryPicker'
import AccountSelector from '../components/AccountSelector'
import PersonaPicker from '../components/PersonaPicker'
import BudgetItemPicker from '../components/BudgetItemPicker'
import { useToast } from '../components/Toast'
import { getCategories, getSubcategories, getAccounts, getPersonas, createTransaction, createTransfer, createIncome as createIncomeRecord } from '../lib/supabase'
import { recalculateUnidentified } from '../lib/balanceUpdates'
import { today, cn } from '../lib/utils'

const TABS = [
  { key: 'expense', label: 'Gasto' },
  { key: 'income', label: 'Ingreso' },
  { key: 'transfer', label: 'Transferencia' },
]

export default function AddTransaction() {
  const { type: initialType } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const amountRef = useRef(null)

  const [tab, setTab] = useState(initialType || 'expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState(null)
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(today())
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [accounts, setAccounts] = useState([])
  const [personas, setPersonas] = useState([])
  const [personId, setPersonId] = useState(null)
  const [subcategoryId, setSubcategoryId] = useState(null)
  const [budgetItemId, setBudgetItemId] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadData()
    amountRef.current?.focus()
  }, [])

  async function loadData() {
    const [catRes, subRes, accRes, perRes] = await Promise.all([getCategories(), getSubcategories(), getAccounts(), getPersonas()])
    setCategories(catRes.data || [])
    setSubcategories(subRes.data || [])
    const accs = accRes.data || []
    setAccounts(accs)
    setPersonas(perRes.data || [])
    if (accs.length) setAccountId(accs[0].id)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) return
    setSaving(true)

    try {
      if (tab === 'transfer') {
        if (!accountId || !toAccountId) { setSaving(false); return }
        await createTransfer(accountId, toAccountId, Number(amount), description || null, date)
        await Promise.all([
          recalculateUnidentified(accountId),
          recalculateUnidentified(toAccountId),
        ])
      } else {
        const payload = {
          amount: Number(amount),
          type: tab,
          category_id: categoryId || null,
          subcategory_id: subcategoryId || null,
          account_id: accountId || null,
          person_id: personId || null,
          description: description || null,
          date,
          budget_item_id: budgetItemId || null,
        }
        await createTransaction(payload)
        if (accountId) {
          await recalculateUnidentified(accountId)
        }
      }
      showToast(tab === 'expense' ? 'Gasto registrado' : tab === 'income' ? 'Ingreso registrado' : 'Transferencia registrada')
      navigate('/app')
    } catch {
      showToast('Error al guardar', 'error')
    }
    setSaving(false)
  }

  return (
    <div className="px-4 lg:px-8 py-6 max-w-xl mx-auto">
      <h1 className="text-xl font-semibold text-surface-50 mb-5">Registrar</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-800 border border-white/[0.06] rounded-lg p-1 mb-6">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setCategoryId(null) }}
            className={cn(
              'flex-1 py-2 text-sm rounded-md transition-colors cursor-pointer',
              tab === t.key ? 'bg-surface-600 text-surface-50 font-semibold' : 'text-surface-400 hover:text-surface-200'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Amount */}
        <div>
          <label className="block text-xs text-surface-400 font-medium mb-1.5">Monto</label>
          <input
            ref={amountRef}
            type="number"
            inputMode="numeric"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0"
            className="input text-2xl mono text-center py-4"
          />
        </div>

        {/* Category */}
        {tab !== 'transfer' && (
          <div>
            <label className="block text-xs text-surface-400 font-medium mb-2">Categoría</label>
            <CategoryPicker categories={categories} selectedId={categoryId} onSelect={setCategoryId} type={tab} />
          </div>
        )}

        {/* Subcategory */}
        {tab !== 'transfer' && (
          <SubcategoryPicker subcategories={subcategories} selectedId={subcategoryId} onSelect={setSubcategoryId} type={tab} />
        )}

        {/* Account */}
        <AccountSelector accounts={accounts} selectedId={accountId} onChange={setAccountId} label={tab === 'transfer' ? 'Cuenta origen' : 'Cuenta'} />

        {/* Transfer destination */}
        {tab === 'transfer' && (
          <>
            <div className="flex justify-center">
              <div className="w-8 h-8 rounded-lg bg-surface-700 flex items-center justify-center">
                <ArrowLeftRight size={16} className="text-surface-400" />
              </div>
            </div>
            <AccountSelector accounts={accounts} selectedId={toAccountId} onChange={setToAccountId} label="Cuenta destino" excludeId={accountId} />
          </>
        )}

        {/* Person */}
        {tab !== 'transfer' && (
          <PersonaPicker personas={personas} selectedId={personId} onChange={setPersonId} label="Persona (opcional)" />
        )}

        {/* Budget item */}
        {tab !== 'transfer' && (
          <BudgetItemPicker date={date} selectedId={budgetItemId} onSelect={setBudgetItemId} transactionType={tab} />
        )}

        {/* Description */}
        <div>
          <label className="block text-xs text-surface-400 font-medium mb-1.5">Descripción (opcional)</label>
          <input
            type="text"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Ej: Almuerzo, Uber..."
            className="input"
          />
        </div>

        {/* Date */}
        <div>
          <label className="block text-xs text-surface-400 font-medium mb-1.5">Fecha</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="input"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={saving || !amount}
          className="btn-primary w-full py-3 text-base disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Guardando...' : 'Guardar'}
        </button>
      </form>
    </div>
  )
}
