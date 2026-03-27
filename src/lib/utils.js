// Formateo de moneda COP (sin decimales)
const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatCurrency(amount) {
  if (amount == null || isNaN(amount)) return '$0'
  return copFormatter.format(amount)
}

// Formato compacto para números grandes
export function formatCompact(amount) {
  if (amount == null) return '0'
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)}K`
  return `${sign}${abs}`
}

// Formateo de fechas relativas
export function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr + 'T00:00:00')
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.floor((today - date) / 86400000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  if (diff === -1) return 'Mañana'
  return date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
}

export function formatDateLong(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatPercent(value) {
  if (value == null) return '0%'
  return Number.isInteger(value) ? `${value}%` : `${value.toFixed(1)}%`
}

// Tipos de cuenta
export const ACCOUNT_TYPES = {
  bank: { label: 'Cuenta bancaria', icon: '🏦' },
  digital: { label: 'Billetera digital', icon: '📲' },
  cash: { label: 'Efectivo', icon: '💵' },
  credit_card: { label: 'Tarjeta de crédito', icon: '💳' },
  savings: { label: 'Cuenta de ahorros', icon: '🐷' },
}

export const FREQUENCIES = {
  monthly: 'Mensual',
  biweekly: 'Quincenal',
  weekly: 'Semanal',
  yearly: 'Anual',
}

export const INCOME_TYPES = {
  fixed: 'Fijo',
  expected: 'Previsto',
  occasional: 'Ocasional',
}

export const DEBT_STRATEGIES = {
  fixed_payment: 'Cuota fija',
  fixed_term: 'Plazo fijo',
  minimum: 'Pago mínimo',
}

export const INVESTMENT_TYPES = {
  cdt: 'CDT',
  fund: 'Fondo',
  stocks: 'Acciones',
  crypto: 'Crypto',
  real_estate: 'Finca raíz',
  other: 'Otro',
}

export const BUDGET_ITEM_TYPES = {
  fixed_expense: 'Gasto fijo',
  debt_payment: 'Pago deuda',
  savings: 'Ahorro',
  leisure: 'Ocio',
  income: 'Ingreso',
  other: 'Otro',
}

export const PERSONA_ICONS = ['👤', '👩', '👨', '🏢', '🏦', '👥', '🤝', '💼']

// Concatenación condicional de clases CSS
export function cn(...args) {
  return args.filter(Boolean).join(' ')
}

// Signo y color según tipo de transacción
export function getTransactionSign(type) {
  if (type === 'income') return '+'
  if (type === 'expense') return '-'
  return '↔'
}

export function getTransactionColor(type) {
  if (type === 'income') return 'text-income'
  if (type === 'expense') return 'text-expense'
  return 'text-transfer'
}

export const COLOR_LIST = [
  '#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#6366f1',
  '#a855f7', '#e11d48', '#0ea5e9', '#84cc16', '#d946ef',
]

// Obtener primer y último día del mes
export function getMonthRange(date) {
  const d = new Date(date + 'T00:00:00')
  const first = new Date(d.getFullYear(), d.getMonth(), 1)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0)
  return {
    start: first.toISOString().split('T')[0],
    end: last.toISOString().split('T')[0],
  }
}

// Formatear mes como "Marzo 2026"
export function formatMonth(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
    .replace(/^\w/, c => c.toUpperCase())
}

// Obtener fecha de hoy en formato YYYY-MM-DD
export function today() {
  return new Date().toISOString().split('T')[0]
}

// Obtener primer día del mes actual
export function currentMonthStart() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0]
}
