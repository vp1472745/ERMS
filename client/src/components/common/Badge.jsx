const STATUS_COLORS = {
  draft: 'bg-slate-100 text-slate-700',
  not_started: 'bg-slate-100 text-slate-600',
  published: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-indigo-100 text-indigo-700',
  submitted: 'bg-sky-100 text-sky-700',
  under_review: 'bg-amber-100 text-amber-800',
  pending: 'bg-amber-100 text-amber-800',
  revision_requested: 'bg-orange-100 text-orange-700',
  approved: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-emerald-100 text-emerald-700',
  shortlisted: 'bg-purple-100 text-purple-700',
  ready_for_purchase: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-rose-100 text-rose-700',
  cancelled: 'bg-rose-100 text-rose-700',
  dropped: 'bg-rose-100 text-rose-700',
  active: 'bg-emerald-100 text-emerald-700',
  inactive: 'bg-rose-100 text-rose-700',
};

function Badge({ status, text }) {
  const key = (status || '').toLowerCase();
  const colorClass = STATUS_COLORS[key] || 'bg-slate-100 text-slate-700';
  const label = text || (status ? status.replace(/_/g, ' ') : 'Unknown');

  return (
    <span
      className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full capitalize ${colorClass}`}
    >
      {label}
    </span>
  );
}

export default Badge;

