export function SummaryCard({ label, value, unit, subtitle, icon: Icon, accent = 'teal' }) {
  const accentStyles = {
    teal: 'bg-teal-50 text-teal-700',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    slate: 'bg-slate-100 text-slate-700',
  };

  const displayValue = value === null || value === undefined ? '—' : value;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-card transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{displayValue}</span>
            {unit && displayValue !== '—' && (
              <span className="text-xs font-medium text-slate-500">{unit}</span>
            )}
          </div>
          {subtitle && <p className="mt-1.5 text-xs text-slate-500 truncate">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              accentStyles[accent] || accentStyles.teal
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
