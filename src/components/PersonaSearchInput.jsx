import { useState, useRef, useEffect } from 'react'
import { Plus, X } from 'lucide-react'
import { cn } from '../lib/utils'

export default function PersonaSearchInput({ personas = [], selectedId, onChange, onCreatePersona, label }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)

  const selected = selectedId ? personas.find(p => p.id === selectedId) : null

  // Cerrar dropdown al hacer click afuera
  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filtered = query.trim()
    ? personas.filter(p => p.name.toLowerCase().includes(query.toLowerCase()))
    : personas

  const exactMatch = query.trim() && personas.some(p => p.name.toLowerCase() === query.trim().toLowerCase())

  function handleSelect(persona) {
    onChange(persona.id, persona.name)
    setQuery('')
    setOpen(false)
  }

  function handleClear() {
    onChange(null, '')
    setQuery('')
  }

  async function handleCreate() {
    if (!query.trim()) return
    const newPersona = await onCreatePersona(query.trim())
    if (newPersona) {
      onChange(newPersona.id, newPersona.name)
      setQuery('')
      setOpen(false)
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      {label && <label className="block text-sm text-dark-400 mb-1.5">{label}</label>}

      {selected ? (
        <div className="flex items-center gap-2 w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-3">
          <span className="text-sm">{selected.icon || '👤'}</span>
          <span className="text-sm text-dark-100 flex-1">{selected.name}</span>
          <button type="button" onClick={handleClear} className="p-0.5 text-dark-500 hover:text-dark-300">
            <X size={14} />
          </button>
        </div>
      ) : (
        <input
          type="text"
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          placeholder="Buscar o crear persona..."
          className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-3 text-sm text-dark-100 focus:outline-none focus:border-plat-500"
        />
      )}

      {open && !selected && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-dark-800 border border-dark-700 rounded-xl overflow-hidden shadow-lg max-h-48 overflow-y-auto">
          {filtered.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelect(p)}
              className="w-full px-4 py-2.5 flex items-center gap-2 text-left hover:bg-dark-700/50 transition-colors"
            >
              <span className="text-sm">{p.icon || '👤'}</span>
              <span className="text-sm text-dark-100">{p.name}</span>
            </button>
          ))}

          {query.trim() && !exactMatch && (
            <button
              type="button"
              onClick={handleCreate}
              className="w-full px-4 py-2.5 flex items-center gap-2 text-left hover:bg-plat-500/10 border-t border-dark-700/50 text-plat-500"
            >
              <Plus size={14} />
              <span className="text-sm">Agregar "{query.trim()}"</span>
            </button>
          )}

          {filtered.length === 0 && (!query.trim() || exactMatch) && (
            <div className="px-4 py-3 text-xs text-dark-500 text-center">
              {query.trim() ? 'Ya existe esta persona' : 'No hay personas registradas'}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
