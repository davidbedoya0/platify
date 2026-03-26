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
        // Recalcular para ambas cuentas si tienen actualizaciones de balance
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
        // Recalcular gastos no identificados si la cuenta tiene actualizaciones de balance
        if (accountId) {
          await recalculateUnidentified(accountId)
        }
      }
      showToast(tab === 'expense' ? 'Gasto registrado' : tab === 'income' ? 'Ingreso registrado' : 'Transferencia registrada')
      navigate('/')
    } catch {
      showToast('Error al guardar', 'error')
    }
    setSaving(false)
  }

  return (
    <div className="px-4 py-6 max-w-lg lg:max-w-xl mx-auto">
      <h1 className="text-xl font-bold mb-4">Registrar</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-800 rounded-xl p-1 mb-6">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setCategoryId(null) }}
            className={cn(
              'flex-1 py-2 text-sm rounded-lg transition-colors',
              tab === t.key ? 'bg-dark-700 text-dark-100 font-semibold' : 'text-dark-500'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Monto */}
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Monto</label>
          <input
            ref={amountRef}
            type="number"
            inputMode="numeric"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0"
            className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-4 text-2xl mono text-dark-100 text-center focus:outline-none focus:border-plat-500"
          />
        </div>

        {/* Categoría (solo para gasto/ingreso) */}
        {tab !== 'transfer' && (
          <div>
            <label className="block text-sm text-dark-400 mb-2">Categoría</label>
            <CategoryPicker
              categories={categories}
              selectedId={categoryId}
              onSelect={setCategoryId}
              type={tab}
            />
          </div>
        )}

        {/* Subcategoría (solo para gasto/ingreso) */}
        {tab !== 'transfer' && (
          <SubcategoryPicker
            subcategories={subcategories}
            selectedId={subcategoryId}
            onSelect={setSubcategoryId}
            type={tab}
          />
        )}

        {/* Cuenta */}
        <AccountSelector
          accounts={accounts}
          selectedId={accountId}
          onChange={setAccountId}
          label={tab === 'transfer' ? 'Cuenta origen' : 'Cuenta'}
        />

        {/* Cuenta destino (transferencia) */}
        {tab === 'transfer' && (
          <>
            <div className="flex justify-center">
              <ArrowLeftRight size={20} className="text-dark-500" />
            </div>
            <AccountSelector
              accounts={accounts}
              selectedId={toAccountId}
              onChange={setToAccountId}
              label="Cuenta destino"
              excludeId={accountId}
            />
          </>
        )}

        {/* Persona (solo para gasto/ingreso) */}
        {tab !== 'transfer' && (
          <PersonaPicker personas={personas} selectedId={personId} onChange={setPersonId} label="Persona (opcional)" />
        )}

        {/* Asociar a presupuesto */}
        {tab !== 'transfer' && (
          <BudgetItemPicker
            date={date}
            selectedId={budgetItemId}
            onSelect={setBudgetItemId}
            transactionType={tab}
          />
        )}

        {/* Descripción */}
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Descripción (opcional)</label>
          <input
            type="text"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Ej: Almuerzo, Uber..."
            className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
          />
        </div>

        {/* Fecha */}
        <div>
          <label className="block text-sm text-dark-400 mb-1.5">Fecha</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
          />
        </div>

        {/* Botón guardar */}
        <button
          type="submit"
          disabled={saving || !amount}
          className="w-full py-3.5 bg-plat-500 text-dark-900 font-bold rounded-xl hover:bg-plat-400 transition-colors disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Guardar'}
        </button>
      </form>
    </div>
  )
}
