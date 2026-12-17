import { StatusBadge } from '../../shipments/index.js';
import { STATUS_COLORS, AT_RISK_COLOR } from '../constants.js';

/**
 * Side list of active trucks; selection is shared with the map markers.
 */
export function TruckList({ trucks, selectedId, onSelect }) {
  if (trucks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center text-sm text-neutral-500">
        No trucks on the road. Press Start to dispatch orders.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-neutral-100 overflow-hidden rounded-xl border border-neutral-200 bg-white">
      {trucks.map((truck) => {
        const isSelected = truck.shipmentId === selectedId;
        const dotColor = truck.isAtRisk ? AT_RISK_COLOR : STATUS_COLORS[truck.status];
        return (
          <li key={truck.shipmentId}>
            <button
              type="button"
              onClick={() => onSelect(truck.shipmentId)}
              aria-pressed={isSelected}
              className={`flex min-h-11 w-full items-start gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900 ${isSelected ? 'bg-neutral-100' : 'hover:bg-neutral-50'}`}
            >
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-xs font-semibold text-neutral-950">{truck.trackingNumber}</span>
                <span className="block truncate text-xs text-neutral-500">
                  {truck.origin.name} → {truck.destination.name}
                </span>
                <span className="mt-1.5 block">
                  <StatusBadge status={truck.status} isAtRisk={truck.isAtRisk} />
                </span>
              </span>
              {truck.problem && (
                <span className="shrink-0 rounded-full border border-neutral-200 px-2 py-0.5 font-mono text-[11px] text-neutral-600">
                  {truck.problem}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
