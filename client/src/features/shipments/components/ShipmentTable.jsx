import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRelativeTime, formatTimestamp } from '../../../shared/utils/formatDate.js';
import { StatusBadge } from './StatusBadge.jsx';
import { StatusProgress } from './StatusProgress.jsx';

export function ShipmentTable({ shipments, recentIds }) {
  return (
    <>
      {/* Mobile card list (360px+) */}
      <div className="grid gap-3 md:hidden">
        {shipments.map((shipment, idx) => {
          const isRecent = recentIds?.has(shipment._id);
          return (
            <article
              key={shipment._id}
              style={{ animationDelay: `${Math.min(idx * 20, 160)}ms` }}
              className={`animate-fade-slide-up rounded-xl border p-4 transition-colors duration-150 ${
                isRecent ? 'animate-live-flash ' : ''
              }${
                shipment.isAtRisk
                  ? 'border-rose-200 bg-rose-50/40'
                  : 'border-neutral-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-semibold text-neutral-950">
                    {shipment.trackingNumber}
                  </p>
                  <p className="text-xs text-neutral-500">{shipment.carrier}</p>
                </div>
                <StatusBadge status={shipment.status} isAtRisk={shipment.isAtRisk} />
              </div>

              <div className="mt-3 text-sm text-neutral-800">
                <p className="font-medium">
                  {shipment.origin}{' '}
                  <span className="text-neutral-400" aria-hidden="true">→</span>{' '}
                  {shipment.destination}
                </p>
                {shipment.product && (
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {shipment.product}
                    {shipment.quantity ? ` · Qty ${shipment.quantity}` : ''}
                  </p>
                )}
                <StatusProgress status={shipment.status} isAtRisk={shipment.isAtRisk} compact />
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3">
                <div>
                  <time
                    dateTime={shipment.lastEventAt}
                    className="block font-mono text-xs tabular-nums text-neutral-700"
                  >
                    {formatTimestamp(shipment.lastEventAt)}
                  </time>
                  <span className="font-mono text-[11px] text-neutral-400">
                    {formatRelativeTime(shipment.lastEventAt)}
                  </span>
                </div>
                <Link
                  to={`/shipments/${shipment._id}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                >
                  Timeline
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {/* Tablet / Desktop table (768px / 1280px+) */}
      <div className="animate-fade-slide-up hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium uppercase tracking-wider text-neutral-500">
            <tr>
              <th scope="col" className="px-4 py-3">Tracking</th>
              <th scope="col" className="px-4 py-3">Route</th>
              <th scope="col" className="px-4 py-3">Carrier / Cargo</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3">Last Update (Date &amp; Time)</th>
              <th scope="col" className="px-4 py-3 text-right">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {shipments.map((shipment) => {
              const isRecent = recentIds?.has(shipment._id);
              return (
                <tr
                  key={shipment._id}
                  className={`transition-colors duration-150 ${
                    isRecent ? 'animate-live-flash ' : ''
                  }${
                    shipment.isAtRisk
                      ? 'bg-rose-50/35 hover:bg-rose-50/60'
                      : 'hover:bg-neutral-50'
                  }`}
                >
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-neutral-950">
                    {shipment.trackingNumber}
                  </td>
                  <td className="px-4 py-3.5 text-neutral-700">
                    <span>{shipment.origin}</span>{' '}
                    <span className="text-neutral-400" aria-hidden="true">→</span>{' '}
                    <span>{shipment.destination}</span>
                  </td>
                  <td className="px-4 py-3.5 text-neutral-700">
                    <div className="font-medium text-neutral-900">{shipment.carrier}</div>
                    {shipment.product && (
                      <div className="text-xs text-neutral-500">
                        {shipment.product}
                        {shipment.quantity ? ` · ${shipment.quantity}` : ''}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={shipment.status} isAtRisk={shipment.isAtRisk} />
                    <StatusProgress status={shipment.status} isAtRisk={shipment.isAtRisk} compact />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <time
                      dateTime={shipment.lastEventAt}
                      className="block font-mono text-xs tabular-nums text-neutral-800"
                    >
                      {formatTimestamp(shipment.lastEventAt)}
                    </time>
                    <span className="font-mono text-[11px] text-neutral-400">
                      {formatRelativeTime(shipment.lastEventAt)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <Link
                      to={`/shipments/${shipment._id}`}
                      className="group inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                    >
                      View
                      <ArrowUpRight
                        className="h-4 w-4 text-neutral-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-900"
                        aria-hidden="true"
                      />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
