import { MapPin } from 'lucide-react';
import { formatDateTime } from '../../../shared/utils/formatDate.js';
import { StatusBadge } from './StatusBadge.jsx';

export function ShipmentTimeline({ events }) {
  if (!events || events.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-sm text-slate-600 backdrop-blur-md">
        No events recorded yet for this shipment.
      </p>
    );
  }

  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200/80 pl-6">
      {events.map((event, index) => (
        <li
          key={event._id || event.idempotencyKey}
          style={{ animationDelay: `${Math.min(index * 35, 210)}ms` }}
          className="animate-fade-slide-up relative"
        >
          <span
            aria-hidden="true"
            className={`absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-white shadow-xs ${
              index === 0 ? 'bg-blue-600 ring-4 ring-blue-600/20' : 'bg-slate-400'
            }`}
          />
          <div className="rounded-2xl border border-slate-200/75 bg-white/75 p-4 backdrop-blur-md shadow-[0_6px_24px_rgb(15,23,42,0.04)] transition-all duration-200 hover:bg-white/95">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={event.status} />
              <time
                dateTime={event.occurredAt}
                className="text-xs font-medium text-slate-600"
              >
                {formatDateTime(event.occurredAt)}
              </time>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-900">
              <MapPin className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>{event.location}</span>
              {event.lat != null && event.lng != null && (
                <span className="text-xs font-normal text-slate-500">
                  ({event.lat.toFixed(2)}, {event.lng.toFixed(2)})
                </span>
              )}
            </div>
            {event.notes && (
              <p className="mt-1 text-sm text-slate-600">{event.notes}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
