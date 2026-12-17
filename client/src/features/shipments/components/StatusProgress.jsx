const STEPS = ['CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const STEP_INDEX = {
  CREATED: 0,
  PICKED_UP: 1,
  IN_TRANSIT: 2,
  OUT_FOR_DELIVERY: 3,
  DELIVERED: 4,
  DELAYED: 2,
  EXCEPTION: 2,
};

export function StatusProgress({ status, isAtRisk = false, compact = false }) {
  const activeIdx = STEP_INDEX[status] ?? 0;
  const percent = Math.round(((activeIdx + 1) / STEPS.length) * 100);
  const isWarning = isAtRisk || status === 'EXCEPTION' || status === 'DELAYED';
  const barColor =
    status === 'DELIVERED'
      ? 'bg-emerald-600'
      : isWarning
        ? 'bg-rose-600'
        : 'bg-neutral-900';

  if (compact) {
    return (
      <div className="mt-2 h-1 w-24 overflow-hidden rounded-full bg-neutral-200" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${barColor}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${barColor}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="grid grid-cols-5 gap-1 text-[11px] font-medium text-neutral-400">
        {STEPS.map((step, idx) => (
          <span
            key={step}
            className={`truncate ${idx <= activeIdx ? 'text-neutral-900' : ''}`}
          >
            {step.replaceAll('_', ' ')}
          </span>
        ))}
      </div>
    </div>
  );
}
