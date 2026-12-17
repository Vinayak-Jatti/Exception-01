import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRelativeTime } from '../../../shared/utils/formatDate.js';
import { StatusBadge } from './StatusBadge.jsx';

export function ShipmentTable({ shipments }) {
  return (
    <>
      {/* Mobile card list (360px+) */}
      <div className="grid gap-3 md:hidden">
        {shipments.map((shipment, idx) => (
          <article
            key={shipment._id}
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
            className={`animate-fade-slide-up rounded-2xl border p-4 backdrop-blur-md shadow-[0_6px_24px_rgb(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 ${
              shipment.isAtRisk
                ? 'border-red-300/80 bg-red-50/60'
                : 'border-slate-200/75 bg-white/75'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-bold tracking-tight text-slate-900">
                  {shipment.trackingNumber}
                </p>
                <p className="text-xs text-slate-600">{shipment.carrier}</p>
              </div>
              <StatusBadge status={shipment.status} isAtRisk={shipment.isAtRisk} />
            </div>

            <div className="mt-3 text-sm text-slate-700">
              <p className="font-medium">
                {shipment.origin} <span aria-hidden="true">→</span> {shipment.destination}
              </p>
              {shipment.product && (
                <p className="mt-0.5 text-xs text-slate-600">
                  {shipment.product}
                  {shipment.quantity ? ` · Qty ${shipment.quantity}` : ''}
                </p>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-3">
              <span className="text-xs text-slate-600">
                Updated {formatRelativeTime(shipment.lastEventAt)}
              </span>
              <Link
                to={`/shipments/${shipment._id}`}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                Timeline
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      {/* Tablet / Desktop table (768px / 1280px+) */}
      <div className="animate-fade-slide-up hidden overflow-x-auto rounded-2xl border border-slate-200/75 bg-white/75 backdrop-blur-md shadow-[0_8px_30px_rgb(15,23,42,0.04)] md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-3.5">Tracking #</th>
              <th scope="col" className="px-4 py-3.5">Route</th>
              <th scope="col" className="px-4 py-3.5">Carrier / Cargo</th>
              <th scope="col" className="px-4 py-3.5">Status</th>
              <th scope="col" className="px-4 py-3.5">Last Event</th>
              <th scope="col" className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/60">
            {shipments.map((shipment) => (
              <tr
                key={shipment._id}
                className={`transition-colors duration-150 ${
                  shipment.isAtRisk
                    ? 'bg-red-50/50 hover:bg-red-50/80'
                    : 'hover:bg-white/90'
                }`}
              >
                <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold text-slate-900">
                  {shipment.trackingNumber}
                </td>
                <td className="px-4 py-3.5 text-slate-700">
                  {shipment.origin} <span aria-hidden="true">→</span> {shipment.destination}
                </td>
                <td className="px-4 py-3.5 text-slate-700">
                  <div className="font-medium text-slate-900">{shipment.carrier}</div>
                  {shipment.product && (
                    <div className="text-xs text-slate-600">
                      {shipment.product}
                      {shipment.quantity ? ` (${shipment.quantity})` : ''}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge status={shipment.status} isAtRisk={shipment.isAtRisk} />
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                  {formatRelativeTime(shipment.lastEventAt)}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right">
                  <Link
                    to={`/shipments/${shipment._id}`}
                    className="group inline-flex min-h-11 items-center gap-1 rounded-xl px-3 font-semibold text-blue-700 transition-colors hover:bg-blue-50/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    View
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
