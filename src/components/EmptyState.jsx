export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl bg-dark-800 flex items-center justify-center mb-4">
          <Icon size={32} className="text-dark-500" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-dark-300 mb-1">{title}</h3>
      {description && <p className="text-sm text-dark-500 mb-6 max-w-xs">{description}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="px-6 py-2.5 bg-plat-500 text-dark-900 font-semibold rounded-xl hover:bg-plat-400 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
