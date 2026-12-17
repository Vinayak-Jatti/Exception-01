import { PackageOpen } from 'lucide-react';

export function EmptyState({ title = 'No items found', description = 'Try adjusting your filters.' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-white px-4 py-14 text-center">
      <PackageOpen className="mb-3 h-8 w-8 text-neutral-400" aria-hidden="true" />
      <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-neutral-500">{description}</p>
    </div>
  );
}
