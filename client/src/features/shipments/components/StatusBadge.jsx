import { Badge } from '../../../shared/ui/Badge.jsx';

const STATUS_META = {
  CREATED: { tone: 'neutral', dot: 'bg-slate-500' },
  PICKED_UP: { tone: 'indigo', dot: 'bg-indigo-600' },
  IN_TRANSIT: { tone: 'info', dot: 'bg-blue-600' },
  OUT_FOR_DELIVERY: { tone: 'teal', dot: 'bg-cyan-600' },
  DELIVERED: { tone: 'success', dot: 'bg-emerald-600' },
  DELAYED: { tone: 'warning', dot: 'bg-amber-600' },
  EXCEPTION: { tone: 'danger', dot: 'bg-rose-600' },
};

export function StatusBadge({ status, isAtRisk = false }) {
  const meta = STATUS_META[status] || STATUS_META.CREATED;
  const label = (status || 'UNKNOWN').replaceAll('_', ' ');

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge tone={meta.tone}>
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
        {label}
      </Badge>
      {isAtRisk && (
        <Badge tone="danger">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-600" aria-hidden="true" />
          At Risk
        </Badge>
      )}
    </div>
  );
}
