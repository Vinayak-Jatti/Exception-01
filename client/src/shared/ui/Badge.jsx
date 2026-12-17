const TONE_CLASSES = {
  neutral: 'border-neutral-200 bg-neutral-100 text-neutral-700',
  info: 'border-neutral-300 bg-white text-neutral-900',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-rose-200 bg-rose-50 text-rose-700',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
