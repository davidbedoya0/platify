import { Construction } from 'lucide-react'

export default function ComingSoon({ title = 'Próximamente', description }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-accent-muted flex items-center justify-center mb-6">
        <Construction size={28} className="text-accent-DEFAULT" />
      </div>
      <h2 className="font-heading text-2xl font-bold text-text-primary mb-2">{title}</h2>
      <p className="text-sm text-text-tertiary max-w-sm leading-relaxed">
        {description || 'Esta sección está siendo rediseñada. Estará disponible pronto con un diseño completamente nuevo.'}
      </p>
      <div className="mt-8 flex gap-2">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-accent-DEFAULT/40"
            style={{ animation: `pulse-glow 1.5s ease-in-out ${i * 0.3}s infinite` }}
          />
        ))}
      </div>
    </div>
  )
}
