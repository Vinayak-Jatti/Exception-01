import { MapPin } from 'lucide-react';
import { formatTimestamp } from '../../../shared/utils/formatDate.js';
import { StatusBadge } from './StatusBadge.jsx';

export function ShipmentTimeline({ events }) {
  if (!events || events.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center text-sm text-neutral-500">
        No events recorded yet for this shipment.
      </p>
    );
  }

  return (
    <ol className="relative space-y-3 border-l border-neutral-200 pl-6">
      {events.map((event, index) => (
        <li
          key={event._id || event.idempotencyKey}
          style={{ animationDelay: `${Math.min(index * 30, 180)}ms` }}
          className="animate-fade-slide-up relative"
        >
          <span
            aria-hidden="true"
            className={`absolute -left-[29px] top-2 h-2.5 w-2.5 rounded-full border-2 border-[#fafafa] ${
              index === 0 ? 'bg-neutral-950' : 'bg-neutral-400'
            }`}
          />
          <div className="rounded-xl border border-neutral-200 bg-white p-4 transition-colors duration-150 hover:border-neutral-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={event.status} />
              <time
                dateTime={event.occurredAt}
                className="font-mono text-xs tabular-nums text-neutral-600"
              >
                {formatTimestamp(event.occurredAt)}
              </time>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-sm font-medium text-neutral-900">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
              <span>{event.location}</span>
              {event.lat != null && event.lng != null && (
                <span className="font-mono text-xs font-normal tabular-nums text-neutral-400">
                  ({event.lat.toFixed(4)}, {event.lng.toFixed(4)})
                </span>
              )}
            </div>
            {event.notes && (
              <p className="mt-1 text-sm text-neutral-600">{event.notes}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
