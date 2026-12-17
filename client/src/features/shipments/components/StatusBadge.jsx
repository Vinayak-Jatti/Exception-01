import { AlertTriangle } from 'lucide-react';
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
      <Badge tone={tone} className="transition-colors duration-200">
        {label}
      </Badge>
      {isAtRisk && (
        <Badge tone="danger" className="shadow-2xs">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-red-600" />
          </span>
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          AT RISK
        </Badge>
      )}
    </div>
  );
}
