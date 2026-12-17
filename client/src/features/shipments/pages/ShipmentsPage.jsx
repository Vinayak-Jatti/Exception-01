import { AlertTriangle, ArrowUpRight, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDebounce } from '../../../shared/hooks/useDebounce.js';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { ErrorState } from '../../../shared/ui/ErrorState.jsx';
import { Skeleton } from '../../../shared/ui/Skeleton.jsx';
import { formatTimestamp } from '../../../shared/utils/formatDate.js';
import { useAuth } from '../../auth/index.js';
import { CreateShipmentForm } from '../components/CreateShipmentForm.jsx';
import { ShipmentTable } from '../components/ShipmentTable.jsx';
import { useShipments } from '../hooks/useShipments.js';

const STATUS_OPTIONS = [
  'CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'DELAYED',
  'EXCEPTION',
];

function KpiLedger({ total, atRisk, inTransit, delivered }) {
  return (
    <div className="grid grid-cols-2 divide-x divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(10,10,10,0.03)] sm:grid-cols-4 sm:divide-y-0">
      <div className="p-4 sm:p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-400">Total</p>
        <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-neutral-950">{total}</p>
      </div>
      <div className="bg-rose-50/35 p-4 sm:p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-rose-700">At Risk</p>
        <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-rose-700">{atRisk}</p>
      </div>
      <div className="p-4 sm:p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-400">In Transit</p>
        <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-neutral-950">{inTransit}</p>
      </div>
      <div className="p-4 sm:p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-400">Delivered</p>
        <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-700">{delivered}</p>
      </div>
    </div>
  );
}

function ShipmentsToolbar({ searchInput, onSearch, status, onStatus, atRiskOnly, onToggleRisk }) {
  const isSimOnly = searchInput.trim().toUpperCase() === 'SIM-';
  return (
    <div className="space-y-2.5">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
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
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search prefix (e.g. SIM- or DM-10)"
              className="min-h-11 w-full rounded-xl border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="status-filter" className="sr-only">Filter by status</label>
          <select
            id="status-filter"
            value={status}
            onChange={(e) => onStatus(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-950 focus:border-neutral-900 focus:outline-none"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt.replaceAll('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onSearch(isSimOnly ? '' : 'SIM-')}
            aria-pressed={isSimOnly}
            className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border px-3 text-xs font-semibold transition-colors ${
              isSimOnly
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
            }`}
          >
            Simulated
          </button>
          <button
            type="button"
            onClick={onToggleRisk}
            aria-pressed={atRiskOnly}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              atRiskOnly
                ? 'border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800'
                : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            At Risk
          </button>
        </div>
      </div>
    </div>
  );
}

function PaginationBar({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPage(Math.max(1, page - 1))}
        className="min-h-11 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Previous
      </button>
      <span className="font-mono text-xs tabular-nums text-neutral-500">
        Page {page} / {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
        className="min-h-11 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}

export default function ShipmentsPage() {
  const { can } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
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

  const { shipments, meta, loading, error, socketConnected, recentIds, lastLiveTick, refetch } =
    useShipments(filters);

  const counts = useMemo(
    () => ({
      atRisk: shipments.filter((s) => s.isAtRisk).length,
      inTransit: shipments.filter((s) => s.status === 'IN_TRANSIT').length,
      delivered: shipments.filter((s) => s.status === 'DELIVERED').length,
    }),
    [shipments]
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200/80 pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-400">
            01 / Telemetry Ledger · Bengaluru &amp; Karnataka
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-neutral-950 sm:text-3xl">
            Live Shipments
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lastLiveTick && (
            <span className="animate-fade-slide-up rounded-full border border-neutral-200 bg-white px-3 py-1.5 font-mono text-xs tabular-nums text-neutral-700">
              {lastLiveTick.trackingNumber} → {lastLiveTick.status.replaceAll('_', ' ')} · {formatTimestamp(lastLiveTick.at)}
            </span>
          )}
          <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1.5 font-mono text-xs text-neutral-700">
            <span
              className={`h-2 w-2 rounded-full ${socketConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}
              aria-hidden="true"
            />
            {socketConnected ? 'SOCKET LIVE' : 'CONNECTING'}
          </span>
          {can('shipment:create') && (
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 text-xs font-medium text-neutral-900 transition-colors hover:bg-neutral-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Shipment
            </button>
          )}
          <Link
            to="/simulation"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-950 bg-neutral-950 px-3.5 text-xs font-medium text-white transition-colors hover:bg-neutral-800"
          >
            Live Map
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {showCreate && can('shipment:create') && (
        <CreateShipmentForm
          onCreated={() => {
            setShowCreate(false);
            refetch();
          }}
          onCancel={() => setShowCreate(false)}
        />
      )}

      <KpiLedger
        total={meta.total}
        atRisk={counts.atRisk}
        inTransit={counts.inTransit}
        delivered={counts.delivered}
      />

      <ShipmentsToolbar
        searchInput={searchInput}
        onSearch={(v) => { setSearchInput(v); setPage(1); }}
        status={status}
        onStatus={(v) => { setStatus(v); setPage(1); }}
        atRiskOnly={atRiskOnly}
        onToggleRisk={() => { setAtRiskOnly((prev) => !prev); setPage(1); }}
      />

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
          <PaginationBar page={meta.page} totalPages={meta.totalPages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
