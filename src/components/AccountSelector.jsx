import { ACCOUNT_TYPES } from '../lib/utils'

export default function AccountSelector({ accounts = [], selectedId, onChange, label, excludeId }) {
  const filtered = excludeId ? accounts.filter(a => a.id !== excludeId) : accounts

  return (
    <div>
      {label && <label className="block text-sm text-dark-400 mb-1.5">{label}</label>}
      <select
        value={selectedId || ''}
        onChange={e => onChange(e.target.value)}
        className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-3 text-dark-100 text-sm focus:outline-none focus:border-plat-500 appearance-none"
      >
        <option value="">Seleccionar cuenta</option>
        {filtered.map(acc => (
          <option key={acc.id} value={acc.id}>
            {ACCOUNT_TYPES[acc.type]?.icon || '💰'} {acc.name}
          </option>
        ))}
      </select>
    </div>
  )
}
