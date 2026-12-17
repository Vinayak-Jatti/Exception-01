import { PackageOpen } from 'lucide-react';

export function EmptyState({ title = 'No items found', description = 'Try adjusting your filters.' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
      <PackageOpen className="mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-slate-600">{description}</p>
    </div>
  );
}
