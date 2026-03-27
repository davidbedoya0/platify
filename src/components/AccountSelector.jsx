import { ACCOUNT_TYPES } from '../lib/utils'

export default function AccountSelector({ accounts = [], selectedId, onChange, label, excludeId }) {
  const filtered = excludeId ? accounts.filter(a => a.id !== excludeId) : accounts

  return (
    <div>
      {label && <label className="text-xs text-surface-400 font-medium block mb-1.5">{label}</label>}
      <select
        value={selectedId || ''}
        onChange={e => onChange(e.target.value)}
        className="input w-full appearance-none cursor-pointer"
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
