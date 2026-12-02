function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <div className={`bg-white border border-slate-200 rounded-2xl sm:rounded-xl shadow-xs ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100">
          <div className="min-w-0">
            {title && <h3 className="text-sm sm:text-base font-semibold text-slate-900">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

export default Card;
