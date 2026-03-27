export default function PersonaPicker({ personas = [], selectedId, onChange, label }) {
  return (
    <div>
      {label && <label className="text-xs text-surface-400 font-medium block mb-1.5">{label}</label>}
      <select
        value={selectedId || ''}
        onChange={e => onChange(e.target.value || null)}
        className="input w-full appearance-none cursor-pointer"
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
