import { ArrowLeft, Calendar, Package, Truck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Card } from '../../../shared/ui/Card.jsx';
import { ErrorState } from '../../../shared/ui/ErrorState.jsx';
import { Skeleton } from '../../../shared/ui/Skeleton.jsx';
import { formatDateTime } from '../../../shared/utils/formatDate.js';
import { ShipmentTimeline } from '../components/ShipmentTimeline.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useShipmentDetail } from '../hooks/useShipmentDetail.js';

export default function ShipmentDetailPage() {
  const { id } = useParams();
  const { shipment, events, loading, error, refetch } = useShipmentDetail(id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Shipments
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : !shipment ? (
        <ErrorState message="Shipment not found" />
      ) : (
        <>
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Tracking Number
                </p>
                <h1 className="mt-0.5 font-mono text-2xl font-bold text-slate-900">
                  {shipment.trackingNumber}
                </h1>
                <p className="mt-1 text-sm text-slate-700">
                  {shipment.origin} <span aria-hidden="true">→</span> {shipment.destination}
                </p>
              </div>
              <StatusBadge status={shipment.status} isAtRisk={shipment.isAtRisk} />
            </div>

            <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-slate-500">Carrier</dt>
                  <dd className="font-medium text-slate-900">{shipment.carrier}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Package className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-slate-500">Product</dt>
                  <dd className="font-medium text-slate-900">
                    {shipment.product || 'Standard Paper Freight'}
                    {shipment.quantity ? ` (Qty ${shipment.quantity})` : ''}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-slate-500">Estimated Arrival</dt>
                  <dd className="font-medium text-slate-900">
                    {formatDateTime(shipment.eta)}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          <section aria-labelledby="timeline-heading" className="space-y-3">
            <h2 id="timeline-heading" className="text-lg font-bold text-slate-900">
              Event Timeline ({events.length})
            </h2>
            <ShipmentTimeline events={events} />
          </section>
        </>
      )}
    </div>
  );
}
