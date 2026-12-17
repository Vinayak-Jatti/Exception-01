import { ArrowLeft, Calendar, Package, Truck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Card } from '../../../shared/ui/Card.jsx';
import { ErrorState } from '../../../shared/ui/ErrorState.jsx';
import { Skeleton } from '../../../shared/ui/Skeleton.jsx';
import { formatDateTime } from '../../../shared/utils/formatDate.js';
import { ShipmentTimeline } from '../components/ShipmentTimeline.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { StatusProgress } from '../components/StatusProgress.jsx';
import { useShipmentDetail } from '../hooks/useShipmentDetail.js';

export default function ShipmentDetailPage() {
  const { id } = useParams();
  const { shipment, events, loading, error, refetch } = useShipmentDetail(id);

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Shipments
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
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-neutral-400">
                  Tracking Number
                </p>
                <h1 className="mt-1 font-mono text-2xl font-semibold tracking-tight text-neutral-950">
                  {shipment.trackingNumber}
                </h1>
                <p className="mt-1 text-sm text-neutral-600">
                  {shipment.origin} <span aria-hidden="true">→</span> {shipment.destination}
                </p>
              </div>
              <StatusBadge status={shipment.status} isAtRisk={shipment.isAtRisk} />
            </div>

            <div className="mt-6 border-t border-neutral-100 pt-5">
              <StatusProgress status={shipment.status} isAtRisk={shipment.isAtRisk} />
            </div>

            <dl className="mt-6 grid gap-4 border-t border-neutral-100 pt-5 text-sm sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-neutral-500">Carrier</dt>
                  <dd className="font-medium text-neutral-900">{shipment.carrier}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Package className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-neutral-500">Product</dt>
                  <dd className="font-medium text-neutral-900">
                    {shipment.product || 'Standard Paper Freight'}
                    {shipment.quantity ? ` · Qty ${shipment.quantity}` : ''}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-neutral-500">Estimated Arrival</dt>
                  <dd className="font-medium text-neutral-900">
                    {formatDateTime(shipment.eta)}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          <section aria-labelledby="timeline-heading" className="space-y-4">
            <h2 id="timeline-heading" className="text-base font-semibold text-neutral-950">
              Event Timeline ({events.length})
            </h2>
            <ShipmentTimeline events={events} />
          </section>
        </>
      )}
    </div>
  );
}
