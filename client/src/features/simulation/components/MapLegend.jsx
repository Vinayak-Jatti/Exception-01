import { AT_RISK_COLOR, STATUS_COLORS } from '../constants.js';

const ITEMS = [
  { label: 'Created', color: STATUS_COLORS.CREATED },
  { label: 'Picked Up', color: STATUS_COLORS.PICKED_UP },
  { label: 'In Transit', color: STATUS_COLORS.IN_TRANSIT },
  { label: 'Out for Delivery', color: STATUS_COLORS.OUT_FOR_DELIVERY },
  { label: 'Delayed', color: STATUS_COLORS.DELAYED },
  { label: 'Exception / At Risk', color: AT_RISK_COLOR },
  { label: 'Delivered', color: STATUS_COLORS.DELIVERED },
];

/**
 * Editorial legend strip showing truck PNG color coding across every shipment level.
 */
export function MapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-neutral-200 bg-neutral-50/90 px-4 py-2.5 text-xs text-neutral-600">
      <span className="inline-flex items-center gap-1.5 font-medium text-neutral-900">
        <span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-neutral-950 font-mono text-[8px] font-bold text-white" aria-hidden="true">
          WH
        </span>
        Bengaluru Hubs (4)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-slate-700 bg-white" aria-hidden="true" />
        Karnataka Cities (8)
      </span>
      {ITEMS.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}
