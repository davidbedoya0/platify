import { useState, useEffect } from 'react'
import { getBudgetItemsByMonth } from '../lib/supabase'
import { formatCurrency, BUDGET_ITEM_TYPES } from '../lib/utils'

/**
 * Selector de item de presupuesto filtrado por mes.
 * Props:
 *  - date: fecha (YYYY-MM-DD) para determinar el mes
 *  - selectedId: ID del budget_item seleccionado
 *  - onSelect(id): callback al seleccionar
 *  - transactionType: 'expense' | 'income' para filtrar items relevantes
 */
export default function BudgetItemPicker({ date, selectedId, onSelect, transactionType = 'expense' }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)

  const month = date ? date.slice(0, 7) + '-01' : null

  useEffect(() => {
    if (!month) { setItems([]); return }
    setLoading(true)
    getBudgetItemsByMonth(month).then(({ data }) => {
      // Filtrar: si transactionType es expense, mostrar items que no son income; si income, mostrar solo income
      const filtered = (data || []).filter(item =>
        transactionType === 'income' ? item.type === 'income' : item.type !== 'income'
      )
      setItems(filtered)
      setLoading(false)
    })
  }, [month, transactionType])

  if (loading) return <p className="text-xs text-surface-500 py-1">Cargando presupuesto...</p>
  if (items.length === 0) return null

  // Agrupar por tipo
  const grouped = {}
  items.forEach(item => {
    if (!grouped[item.type]) grouped[item.type] = []
    grouped[item.type].push(item)
  })

  return (
    <div>
      <label className="text-xs text-surface-400 font-medium block mb-1.5">Asociar a presupuesto (opcional)</label>
      <select
        value={selectedId || ''}
        onChange={e => onSelect(e.target.value || null)}
        className="input w-full appearance-none cursor-pointer"
      >
        <option value="">Sin asociar</option>
        {Object.entries(grouped).map(([type, typeItems]) => (
          <optgroup key={type} label={BUDGET_ITEM_TYPES[type] || type}>
            {typeItems.map(item => (
              <option key={item.id} value={item.id}>
                {item.category?.icon || ''} {item.label} — {formatCurrency(item.amount)}
                {item.budget?.name ? ` (${item.budget.name})` : ''}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  )
}
