import { SeverityBadge } from './SeverityBadge.jsx';

export function InventoryTable({ items }) {
  return (
    <>
      {/* Mobile card list (360px+) */}
      <div className="grid gap-3 md:hidden">
        {items.map((item, idx) => (
          <article
            key={item._id}
            style={{ animationDelay: `${Math.min(idx * 20, 160)}ms` }}
            className={`animate-fade-slide-up rounded-xl border p-4 ${
              item.severity === 'CRITICAL'
                ? 'border-rose-200 bg-rose-50/40'
                : 'border-neutral-200 bg-white'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-xs text-neutral-500">{item.sku}</p>
                <h2 className="truncate text-sm font-semibold text-neutral-950">
                  {item.productName}
                </h2>
              </div>
              <SeverityBadge severity={item.severity} />
            </div>

            <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-neutral-100 pt-3 text-xs">
              <div>
                <dt className="text-neutral-500">On Hand</dt>
                <dd className="font-mono font-semibold tabular-nums text-neutral-950">
                  {item.onHand}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Cover</dt>
                <dd className="font-mono font-semibold tabular-nums text-neutral-950">
                  {item.daysOfCover}d
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Order Qty</dt>
                <dd className="font-mono font-semibold tabular-nums text-neutral-950">
                  {item.recommendedQty}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      {/* Tablet / Desktop table (768px / 1280px+) */}
      <div className="animate-fade-slide-up hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium uppercase tracking-wider text-neutral-500">
            <tr>
              <th scope="col" className="px-4 py-3">Product</th>
              <th scope="col" className="px-4 py-3 text-right">On Hand</th>
              <th scope="col" className="px-4 py-3 text-right">Days of Cover</th>
              <th scope="col" className="px-4 py-3">Severity</th>
              <th scope="col" className="px-4 py-3 text-right">Recommended Order Qty</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {items.map((item) => (
              <tr
                key={item._id}
                className={
                  item.severity === 'CRITICAL'
                    ? 'bg-rose-50/35 hover:bg-rose-50/60'
                    : 'hover:bg-neutral-50'
                }
              >
                <td className="px-4 py-3.5">
                  <div className="font-medium text-neutral-950">{item.productName}</div>
                  <div className="font-mono text-xs text-neutral-500">
                    {item.sku} · Lead {item.leadTimeDays}d · Incoming {item.incoming}
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono tabular-nums text-neutral-900">
                  {item.onHand}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono tabular-nums text-neutral-900">
                  {item.daysOfCover}d
                </td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <SeverityBadge severity={item.severity} />
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-neutral-950">
                  {item.recommendedQty}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
