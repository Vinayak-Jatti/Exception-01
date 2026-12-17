import { Lock, Pause, Play, Zap } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../auth/index.js';
import { PROBLEM_OPTIONS, SPEED_OPTIONS } from '../constants.js';

const FIELD_CLASS =
  'min-h-11 rounded-lg border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none disabled:opacity-50';
const BUTTON_CLASS =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Role-aware simulation controls: visible only to users with `simulation:control`.
 */
export function ControlBar({ engine, selectedTruck, controls }) {
  const { user, can } = useAuth();
  const [problemType, setProblemType] = useState(PROBLEM_OPTIONS[0].value);
  const [randomProblems, setRandomProblems] = useState(false);

  if (!can('simulation:control')) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-xs text-neutral-600">
        <Lock className="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
        <span>
          Read-only view ({user?.role || 'VIEWER'}). Simulation controls require OPS MANAGER or ADMIN access.
        </span>
      </div>
    );
  }

  const running = Boolean(engine?.running);
  const busy = Boolean(controls.pendingAction);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-white p-3">
      <button
        type="button"
        disabled={busy || !engine}
        onClick={() => (running ? controls.pause() : controls.start(randomProblems))}
        className={`${BUTTON_CLASS} ${
          running
            ? 'border border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-50'
            : 'bg-neutral-950 text-white hover:bg-neutral-800'
        }`}
      >
        {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        {running ? 'Pause' : 'Start'}
      </button>

      <label className="sr-only" htmlFor="sim-speed">Simulation speed</label>
      <select
        id="sim-speed"
        value={engine?.speed ?? 1}
        disabled={busy || !engine}
        onChange={(e) => controls.setSpeed(Number(e.target.value))}
        className={FIELD_CLASS}
      >
        {SPEED_OPTIONS.map((speed) => (
          <option key={speed} value={speed}>{speed}x speed</option>
        ))}
      </select>

      <label className="inline-flex min-h-11 items-center gap-2 px-1 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={randomProblems}
          disabled={running}
          onChange={(e) => setRandomProblems(e.target.checked)}
          className="h-4 w-4 accent-neutral-900"
        />
        Random problems
      </label>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="sim-problem">Problem type</label>
        <select
          id="sim-problem"
          value={problemType}
          onChange={(e) => setProblemType(e.target.value)}
          className={FIELD_CLASS}
        >
          {PROBLEM_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy || !running}
          onClick={() => controls.inject(problemType, selectedTruck?.shipmentId)}
          className={`${BUTTON_CLASS} border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100`}
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          {selectedTruck ? `Inject on ${selectedTruck.trackingNumber}` : 'Inject (random truck)'}
        </button>
      </div>
    </div>
  );
}
