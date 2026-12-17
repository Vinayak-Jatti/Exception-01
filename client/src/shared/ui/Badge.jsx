const TONE_CLASSES = {
  neutral: 'bg-slate-100 text-slate-800 border-slate-300',
  info: 'bg-blue-50 text-blue-800 border-blue-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-900 border-amber-300',
  danger: 'bg-red-50 text-red-800 border-red-300',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
