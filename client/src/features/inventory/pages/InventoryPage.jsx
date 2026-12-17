import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDebounce } from '../../../shared/hooks/useDebounce.js';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { ErrorState } from '../../../shared/ui/ErrorState.jsx';
import { Skeleton } from '../../../shared/ui/Skeleton.jsx';
import { InventoryTable } from '../components/InventoryTable.jsx';
import { useInventory } from '../hooks/useInventory.js';

const SEVERITY_OPTIONS = ['', 'CRITICAL', 'WATCH', 'OK'];

export default function InventoryPage() {
  const [searchInput, setSearchInput] = useState('');
  const [severity, setSeverity] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);

  const filters = useMemo(
    () => ({
      severity: severity || undefined,
      search: debouncedSearch.trim() || undefined,
    }),
    [severity, debouncedSearch]
  );

  const { items, summary, loading, error, refetch } = useInventory(filters);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200/80 pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-400">
            03 / CP2 · Stockout &amp; Restock Predictor
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-neutral-950 sm:text-3xl">
            Inventory Forecast
          </h1>
        </div>
        <span className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 font-mono text-xs text-neutral-600">
          14-DAY TARGET COVER
        </span>
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white sm:grid-cols-4 sm:divide-y-0">
        <div className="p-4 sm:p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-400">Products</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-neutral-950">{summary.total}</p>
        </div>
        <div className="bg-rose-50/40 p-4 sm:p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-rose-700">Critical</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-rose-700">{summary.critical}</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-amber-700">Watch</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-amber-700">{summary.watch}</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-emerald-700">OK</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-700">{summary.ok}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="inventory-search" className="sr-only">Search by SKU or product name</label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
              aria-hidden="true"
            />
            <input
              id="inventory-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search SKU or product name..."
              className="min-h-11 w-full rounded-xl border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label htmlFor="severity-filter" className="sr-only">Filter by severity</label>
          <select
            id="severity-filter"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-950 focus:border-neutral-900 focus:outline-none"
          >
            {SEVERITY_OPTIONS.map((opt) => (
              <option key={opt || 'ALL'} value={opt}>
                {opt ? `${opt} severity` : 'All severities'}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No inventory items found"
          description="Run the seed script or clear your search/severity filters."
        />
      ) : (
        <InventoryTable items={items} />
      )}
    </div>
  );
}
