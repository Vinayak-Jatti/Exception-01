const TONE_CLASSES = {
  neutral: 'border-slate-200 bg-slate-100 text-slate-700',
  indigo: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800',
  teal: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-rose-200 bg-rose-50 text-rose-700',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight transition-colors duration-200 ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
