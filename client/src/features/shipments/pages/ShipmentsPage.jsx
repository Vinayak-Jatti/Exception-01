import { AlertTriangle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDebounce } from '../../../shared/hooks/useDebounce.js';
import { Card } from '../../../shared/ui/Card.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { ErrorState } from '../../../shared/ui/ErrorState.jsx';
import { Skeleton } from '../../../shared/ui/Skeleton.jsx';
import { ShipmentTable } from '../components/ShipmentTable.jsx';
import { useShipments } from '../hooks/useShipments.js';

const STATUS_OPTIONS = [
  '',
  'CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'DELAYED',
  'EXCEPTION',
];

export default function ShipmentsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('');
  const [atRiskOnly, setAtRiskOnly] = useState(false);
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(searchInput, 250);

  const filters = useMemo(
    () => ({
      page,
      limit: 20,
      status: status || undefined,
      atRisk: atRiskOnly ? 'true' : undefined,
      search: debouncedSearch.trim() || undefined,
    }),
    [page, status, atRiskOnly, debouncedSearch]
  );

  const {
    shipments,
    meta,
    loading,
    error,
    socketConnected,
    recentIds,
    lastLiveTick,
    refetch,
  } = useShipments(filters);

  const atRiskCount = useMemo(
    () => shipments.filter((item) => item.isAtRisk).length,
    [shipments]
  );
  const inTransitCount = useMemo(
    () => shipments.filter((item) => item.status === 'IN_TRANSIT').length,
    [shipments]
  );
  const deliveredCount = useMemo(
    () => shipments.filter((item) => item.status === 'DELIVERED').length,
    [shipments]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">
            Operations Overview
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
            Live Shipments
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lastLiveTick && (
            <span className="animate-fade-slide-up rounded-full border border-neutral-200 bg-white px-3 py-1.5 font-mono text-xs text-neutral-700">
              {lastLiveTick.trackingNumber} → {lastLiveTick.status.replaceAll('_', ' ')}
            </span>
          )}
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700">
            <span
              className={`h-2 w-2 rounded-full ${
                socketConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              aria-hidden="true"
            />
            <span>{socketConnected ? 'Live' : 'Connecting'}</span>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-neutral-500">Total</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-neutral-950">{meta.total}</p>
        </Card>
        <Card className="border-rose-200 bg-rose-50/40 p-4">
          <p className="text-xs font-medium text-rose-700">At Risk</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-rose-700">{atRiskCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-neutral-500">In Transit</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-neutral-950">{inTransitCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-neutral-500">Delivered</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700">{deliveredCount}</p>
        </Card>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="shipment-search" className="sr-only">
            Search by tracking number prefix
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
              aria-hidden="true"
            />
            <input
              id="shipment-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search tracking # (e.g. DM-10)"
              className="min-h-11 w-full rounded-xl border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-950 focus:border-neutral-900 focus:outline-none"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.filter(Boolean).map((opt) => (
              <option key={opt} value={opt}>
                {opt.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setAtRiskOnly((prev) => !prev);
            setPage(1);
          }}
          aria-pressed={atRiskOnly}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 ${
            atRiskOnly
              ? 'border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800'
              : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
          }`}
        >
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          At Risk Only
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : shipments.length === 0 ? (
        <EmptyState
          title="No shipments match these filters"
          description="Clear your search or status filter, or run the seed script."
        />
      ) : (
        <>
          <ShipmentTable shipments={shipments} recentIds={recentIds} />

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-11 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="font-mono text-xs text-neutral-500">
                Page {meta.page} / {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-11 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
