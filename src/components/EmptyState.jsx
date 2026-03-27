export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {Icon && (
        <div className="w-14 h-14 rounded-xl bg-surface-700 border border-white/[0.06] flex items-center justify-center mb-4">
          <Icon size={28} className="text-surface-400" strokeWidth={1.5} />
        </div>
      )}
      <h3 className="text-base font-semibold text-surface-200 mb-1">{title}</h3>
      {description && <p className="text-sm text-surface-400 mb-6 max-w-xs">{description}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="btn-primary"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
