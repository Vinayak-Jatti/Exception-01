import { ArrowUpRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatTimestamp } from '../../../shared/utils/formatDate.js';
import { StatusBadge } from '../../shipments/index.js';
import { resolveTruckColor } from './markerIcons.js';

/**
 * Live telemetry card for the truck selected on the map or in the fleet list.
 */
export function TruckPanel({ truck, onClose }) {
  if (!truck) return null;
  const percent = Math.round((truck.progress ?? 0) * 100);
  const levelColor = resolveTruckColor(truck.status, truck.isAtRisk);

  return (
    <section
      aria-label={`Truck ${truck.trackingNumber}`}
      className="animate-fade-slide-up rounded-xl border border-neutral-200 bg-white p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-sm font-semibold text-neutral-950">{truck.trackingNumber}</p>
          <p className="text-xs text-neutral-500">
            {truck.origin.name} → {truck.destination.name}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close truck details"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-neutral-900"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusBadge status={truck.status} isAtRisk={truck.isAtRisk} />
        {truck.problem && (
          <span className="rounded-full border border-neutral-200 px-2 py-0.5 font-mono text-[11px] text-neutral-600">
            {truck.problem}
          </span>
        )}
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percent}%`, backgroundColor: levelColor }}
        />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-neutral-500">Route progress</dt>
          <dd className="font-mono tabular-nums text-neutral-900">{percent}%</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Coordinates</dt>
          <dd className="font-mono tabular-nums text-neutral-900">
            {truck.position.lat.toFixed(4)}, {truck.position.lng.toFixed(4)}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-neutral-500">Last telemetry timestamp</dt>
          <dd className="font-mono tabular-nums text-neutral-900">
            {formatTimestamp(truck.lastEventAt)}
          </dd>
        </div>
      </dl>

      <Link
        to={`/shipments/${truck.shipmentId}`}
        className="mt-3 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-neutral-900"
      >
        Open live shipment timeline
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </section>
  );
}
