import { supabase } from './supabase'
import {
  getBalanceUpdates,
  getOrCreateUnidentifiedCategory,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  updateBalanceUpdate,
} from './supabase'

/**
 * Recalcula las transacciones "No Identificado" para todas las actualizaciones
 * de balance de una cuenta. Debe llamarse después de:
 * - Crear/editar/eliminar una actualización de balance
 * - Crear/editar/eliminar una transacción asociada a la cuenta
 */
export async function recalculateUnidentified(accountId) {
  if (!supabase) return

  // 1. Obtener la cuenta (para initial_balance)
  const { data: account } = await supabase
    .from('accounts')
    .select('id, initial_balance')
    .eq('id', accountId)
    .single()
  if (!account) return

  // 2. Obtener todas las actualizaciones de balance ordenadas por fecha
  const { data: updates } = await getBalanceUpdates(accountId)
  if (!updates || updates.length === 0) return

  // 3. Obtener la categoría "No Identificado"
  const categoryId = await getOrCreateUnidentifiedCategory()
  if (!categoryId) return

  // 4. Recopilar IDs de transacciones "no identificadas" existentes para excluirlas
  const unidentifiedTxIds = updates
    .map(u => u.unidentified_transaction_id)
    .filter(Boolean)

  // 5. Procesar cada actualización de balance
  for (let i = 0; i < updates.length; i++) {
    const current = updates[i]
    const previous = i > 0 ? updates[i - 1] : null

    // Balance inicial: el de la actualización anterior, o el initial_balance de la cuenta
    let startBalance
    let dateFrom

    if (previous) {
      startBalance = Number(previous.balance)
      dateFrom = previous.date
    } else {
      startBalance = Number(account.initial_balance)
      dateFrom = null // desde el inicio de los tiempos
    }

    // 6. Calcular la suma de transacciones entre las dos fechas
    // Excluimos las transacciones "no identificadas" generadas automáticamente
    const netMovement = await getNetMovement(accountId, dateFrom, current.date, unidentifiedTxIds)

    // 7. Balance esperado vs balance real
    const expectedBalance = startBalance + netMovement
    const diff = expectedBalance - Number(current.balance)

    // diff > 0 → gastamos más de lo registrado → gasto no identificado
    // diff < 0 → recibimos más de lo registrado → ingreso no identificado
    // diff == 0 → no hay discrepancia

    if (Math.abs(diff) < 0.01) {
      // No hay discrepancia: eliminar transacción no identificada si existe
      if (current.unidentified_transaction_id) {
        await deleteTransaction(current.unidentified_transaction_id)
        await updateBalanceUpdate(current.id, { unidentified_transaction_id: null })
        // Remover del array de exclusión
        const idx = unidentifiedTxIds.indexOf(current.unidentified_transaction_id)
        if (idx !== -1) unidentifiedTxIds.splice(idx, 1)
      }
    } else {
      const txType = diff > 0 ? 'expense' : 'income'
      const txAmount = Math.abs(diff)
      const description = diff > 0
        ? 'Gasto no identificado (ajuste de balance)'
        : 'Ingreso no identificado (ajuste de balance)'

      if (current.unidentified_transaction_id) {
        // Actualizar transacción existente
        await updateTransaction(current.unidentified_transaction_id, {
          amount: txAmount,
          type: txType,
          category_id: categoryId,
          description,
          date: current.date,
          account_id: accountId,
        })
      } else {
        // Crear nueva transacción
        const { data: newTx } = await createTransaction({
          amount: txAmount,
          type: txType,
          category_id: categoryId,
          account_id: accountId,
          description,
          date: current.date,
        })
        if (newTx) {
          await updateBalanceUpdate(current.id, { unidentified_transaction_id: newTx.id })
          unidentifiedTxIds.push(newTx.id)
        }
      }
    }
  }
}

/**
 * Calcula el movimiento neto de una cuenta entre dos fechas.
 * dateFrom es exclusivo (o null para desde el inicio), dateTo es inclusivo.
 * Excluye las transacciones con IDs en excludeIds.
 */
async function getNetMovement(accountId, dateFrom, dateTo, excludeIds) {
  if (!supabase) return 0

  const [totalIncome, totalExpense, totalTransferOut, totalTransferIn] = await Promise.all([
    sumTransactions(accountId, 'income', 'account_id', dateFrom, dateTo, excludeIds),
    sumTransactions(accountId, 'expense', 'account_id', dateFrom, dateTo, excludeIds),
    sumTransactions(accountId, 'transfer', 'account_id', dateFrom, dateTo, excludeIds),
    sumTransactions(accountId, 'transfer', 'to_account_id', dateFrom, dateTo, excludeIds),
  ])

  return totalIncome - totalExpense - totalTransferOut + totalTransferIn
}

async function sumTransactions(accountId, type, accountField, dateFrom, dateTo, excludeIds) {
  if (!supabase) return 0

  let q = supabase
    .from('transactions')
    .select('id, amount')
    .eq(accountField, accountId)
    .eq('type', type)
    .lte('date', dateTo)

  if (dateFrom) q = q.gt('date', dateFrom)

  const { data } = await q
  if (!data) return 0

  return data
    .filter(t => !excludeIds.includes(t.id))
    .reduce((sum, t) => sum + Number(t.amount), 0)
}
