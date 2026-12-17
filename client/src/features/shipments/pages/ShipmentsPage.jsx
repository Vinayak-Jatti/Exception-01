import { AlertTriangle, Radio, Search } from 'lucide-react';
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

  const { shipments, meta, loading, error, socketConnected, refetch } = useShipments(filters);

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Live Shipments
          </h1>
          <p className="text-sm text-slate-600">
            Real-time telemetry &amp; silent-shipment risk monitoring
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md transition-colors duration-200 ${
            socketConnected
              ? 'border-emerald-200/80 bg-emerald-50/80 text-emerald-800'
              : 'border-amber-200/80 bg-amber-50/80 text-amber-800'
          }`}
        >
          <span className="relative flex h-2 w-2" aria-hidden="true">
            {socketConnected && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                socketConnected ? 'bg-emerald-600' : 'bg-amber-500'
              }`}
            />
          </span>
          <Radio className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{socketConnected ? 'Live Socket Connected' : 'Connecting...'}</span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4 hover:-translate-y-0.5">
          <p className="text-xs font-medium text-slate-600">Total Matching</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{meta.total}</p>
        </Card>
        <Card className="border-red-200/80 bg-red-50/50 p-4 hover:-translate-y-0.5">
          <p className="text-xs font-medium text-red-800">At Risk (Page)</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-red-700">{atRiskCount}</p>
        </Card>
        <Card className="p-4 hover:-translate-y-0.5">
          <p className="text-xs font-medium text-slate-600">In Transit</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-blue-700">{inTransitCount}</p>
        </Card>
        <Card className="p-4 hover:-translate-y-0.5">
          <p className="text-xs font-medium text-slate-600">Delivered</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-700">{deliveredCount}</p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="shipment-search" className="sr-only">
              Search by tracking number prefix
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
                className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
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
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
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
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
              atRiskOnly
                ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            At Risk Only
          </button>
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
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
          <ShipmentTable shipments={shipments} />

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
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
