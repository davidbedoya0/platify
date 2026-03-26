export default function PersonaPicker({ personas = [], selectedId, onChange, label }) {
  return (
    <div>
      {label && <label className="block text-sm text-dark-400 mb-1.5">{label}</label>}
      <select
        value={selectedId || ''}
        onChange={e => onChange(e.target.value || null)}
        className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-3 text-dark-100 text-sm focus:outline-none focus:border-plat-500 appearance-none"
      >
        <option value="">Sin persona</option>
        {personas.map(p => (
          <option key={p.id} value={p.id}>
            {p.icon || '👤'} {p.name}
          </option>
        ))}
      </select>
    </div>
  )
}
