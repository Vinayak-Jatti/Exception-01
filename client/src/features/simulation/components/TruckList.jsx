import { formatTimestamp } from '../../../shared/utils/formatDate.js';
import { StatusBadge } from '../../shipments/index.js';
import { resolveTruckColor } from './markerIcons.js';

/**
 * Side list of active trucks with status-level color bar and live date-time stamps.
 */
export function TruckList({ trucks, selectedId, onSelect }) {
  if (trucks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center text-sm text-neutral-500">
        No trucks dispatched from Bengaluru hubs yet. Press Start to begin.
      </p>
    );
  }

  return (
    <ul className="max-h-[460px] divide-y divide-neutral-100 overflow-y-auto rounded-xl border border-neutral-200 bg-white">
      {trucks.map((truck) => {
        const isSelected = truck.shipmentId === selectedId;
        const levelColor = resolveTruckColor(truck.status, truck.isAtRisk);
        const pct = Math.round((truck.progress ?? 0) * 100);
        return (
          <li key={truck.shipmentId}>
            <button
              type="button"
              onClick={() => onSelect(truck.shipmentId)}
              aria-pressed={isSelected}
              className={`flex min-h-11 w-full items-start gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900 ${
                isSelected ? 'bg-neutral-100/90' : 'hover:bg-neutral-50'
              }`}
            >
              <span
                className="mt-1 h-8 w-1.5 shrink-0 rounded-full transition-colors"
                style={{ backgroundColor: levelColor }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-neutral-950">
                    {truck.trackingNumber}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-neutral-500">{pct}%</span>
                </span>
                <span className="block truncate text-xs text-neutral-600">
                  {truck.origin.shortName || truck.origin.name} → {truck.destination.name}
                </span>
                <span className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <StatusBadge status={truck.status} isAtRisk={truck.isAtRisk} />
                  {truck.problem && (
                    <span className="rounded-full border border-neutral-200 bg-white px-2 py-0.5 font-mono text-[10px] text-neutral-700">
                      {truck.problem}
                    </span>
                  )}
                </span>
                <time className="mt-1 block font-mono text-[11px] tabular-nums text-neutral-400">
                  {formatTimestamp(truck.lastEventAt)}
                </time>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
