import { Badge } from '../../../shared/ui/Badge.jsx';

const SEVERITY_META = {
  CRITICAL: { tone: 'danger', dot: 'bg-rose-600 animate-pulse' },
  WATCH: { tone: 'warning', dot: 'bg-amber-600' },
  OK: { tone: 'success', dot: 'bg-emerald-600' },
};

export function SeverityBadge({ severity }) {
  const meta = SEVERITY_META[severity] || SEVERITY_META.OK;
  return (
    <Badge tone={meta.tone}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {severity}
    </Badge>
  );
}
