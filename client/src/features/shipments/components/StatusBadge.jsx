import { Badge } from '../../../shared/ui/Badge.jsx';

const STATUS_TONE = {
  CREATED: 'neutral',
  PICKED_UP: 'info',
  IN_TRANSIT: 'info',
  OUT_FOR_DELIVERY: 'info',
  DELIVERED: 'success',
  DELAYED: 'warning',
  EXCEPTION: 'danger',
};

export function StatusBadge({ status, isAtRisk = false }) {
  const tone = STATUS_TONE[status] || 'neutral';
  const label = (status || 'UNKNOWN').replaceAll('_', ' ');

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge tone={tone}>{label}</Badge>
      {isAtRisk && (
        <Badge tone="danger">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-600" aria-hidden="true" />
          At Risk
        </Badge>
      )}
    </div>
  );
}
