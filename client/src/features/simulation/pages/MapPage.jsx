import { useMemo, useState } from 'react';
import { ErrorState } from '../../../shared/ui/ErrorState.jsx';
import { Skeleton } from '../../../shared/ui/Skeleton.jsx';
import { formatTimestamp } from '../../../shared/utils/formatDate.js';
import { ControlBar } from '../components/ControlBar.jsx';
import { MapLegend } from '../components/MapLegend.jsx';
import { SimulationMap } from '../components/SimulationMap.jsx';
import { TruckList } from '../components/TruckList.jsx';
import { TruckPanel } from '../components/TruckPanel.jsx';
import { useSimulationControls } from '../hooks/useSimulationControls.js';
import { useSimulationState } from '../hooks/useSimulationState.js';
import '../simulation.css';

function SimulationHeader({ engine, truckCount, atRiskCount }) {
  const running = Boolean(engine?.running);
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200/80 pb-5">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-400">
          02 / Karnataka Dispatch Network · Bengaluru
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-neutral-950 sm:text-3xl">
          Live Fleet Telemetry
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {engine?.lastTickAt && (
          <span className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 tabular-nums text-neutral-600">
            TICK #{engine.tickCount} · {formatTimestamp(engine.lastTickAt)}
          </span>
        )}
        <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-neutral-700">
          <span
            className={`h-2 w-2 rounded-full ${running ? 'bg-emerald-500' : 'bg-neutral-400'}`}
            aria-hidden="true"
          />
          {running ? 'ENGINE RUNNING' : 'PAUSED'}
        </span>
        <span className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 tabular-nums text-neutral-700">
          TRUCKS {truckCount}/{engine?.maxTrucks ?? 8}
        </span>
        {atRiskCount > 0 && (
          <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold tabular-nums text-rose-700">
            AT RISK {atRiskCount}
          </span>
        )}
      </div>
    </div>
  );
}

function ActionBanner({ actionError, lastInjection }) {
  if (actionError) {
    return (
      <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
        {actionError}
      </p>
    );
  }
  if (!lastInjection) return null;
  return (
    <p className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 font-mono text-xs text-neutral-700">
      Injected <strong>{lastInjection.type}</strong> on <strong>{lastInjection.truck.trackingNumber}</strong>
    </p>
  );
}

/**
 * Interactive Bengaluru / Karnataka Leaflet dispatch map synced via Socket.io without polling.
 */
export default function MapPage() {
  const { engine, trucks, loading, error, applyState, reload } = useSimulationState();
  const controls = useSimulationControls(applyState);
  const [selectedId, setSelectedId] = useState(null);
  const [viewPreset, setViewPreset] = useState('KARNATAKA');

  const truckList = useMemo(() => Object.values(trucks), [trucks]);
  const atRiskCount = useMemo(() => truckList.filter((t) => t.isAtRisk).length, [truckList]);
  const selectedTruck = selectedId ? trucks[selectedId] ?? null : null;

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error) return <ErrorState message={error} onRetry={() => reload()} />;

  return (
    <div className="space-y-5">
      <SimulationHeader engine={engine} truckCount={truckList.length} atRiskCount={atRiskCount} />
      <ControlBar engine={engine} selectedTruck={selectedTruck} controls={controls} />
      <ActionBanner actionError={controls.actionError} lastInjection={controls.lastInjection} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="sim-map-frame overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(10,10,10,0.03)] lg:col-span-8">
          <div className="h-[360px] w-full sm:h-[460px] lg:h-[540px]">
            <SimulationMap
              warehouses={engine?.warehouses ?? []}
              cities={engine?.cities ?? []}
              trucks={truckList}
              selectedTruck={selectedTruck}
              viewPreset={viewPreset}
              onViewPreset={setViewPreset}
              onSelect={setSelectedId}
            />
          </div>
          <MapLegend />
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <TruckPanel truck={selectedTruck} onClose={() => setSelectedId(null)} />
          <div className="space-y-2">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-500">
              Active Karnataka Fleet ({truckList.length})
            </h2>
            <TruckList trucks={truckList} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
        </aside>
      </div>
    </div>
  );
}
