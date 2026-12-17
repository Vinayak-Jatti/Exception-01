import { AT_RISK_COLOR, STATUS_COLORS } from '../constants.js';

const ITEMS = [
  { label: 'In Transit', color: STATUS_COLORS.IN_TRANSIT },
  { label: 'Out for Delivery', color: STATUS_COLORS.OUT_FOR_DELIVERY },
  { label: 'Delayed', color: STATUS_COLORS.DELAYED },
  { label: 'Exception / At Risk', color: AT_RISK_COLOR },
  { label: 'Delivered', color: STATUS_COLORS.DELIVERED },
];

/**
 * Editorial legend strip beneath the simulation map canvas.
 */
export function MapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-neutral-200 bg-neutral-50/80 px-4 py-2.5 text-xs text-neutral-600">
      <span className="inline-flex items-center gap-1.5 font-medium text-neutral-800">
        <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-neutral-950" aria-hidden="true" />
        Warehouse (4)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-neutral-600 bg-white" aria-hidden="true" />
        City (8)
      </span>
      {ITEMS.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}
