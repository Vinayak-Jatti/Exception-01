import { Link, NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Ledger', end: true },
  { to: '/inventory', label: 'Inventory', end: false },
  { to: '/simulation', label: 'Live Map', end: false },
];

function navClass({ isActive }) {
  return `inline-flex min-h-11 items-center rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 ${
    isActive
      ? 'bg-neutral-950 text-white'
      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
  }`;
}

/**
 * High-contrast editorial shell with sticky masthead and segmented navigation.
 */
export function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#fafafa] text-neutral-950">
      <header className="sticky top-0 z-30 border-b border-neutral-200/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold tracking-tight text-neutral-950 transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          >
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 font-mono text-[11px] font-semibold text-white"
              aria-hidden="true"
            >
              DM
            </span>
            <span>Dunder Mifflin</span>
            <span className="hidden font-normal text-neutral-300 sm:inline">/</span>
            <span className="hidden font-mono text-xs font-normal text-neutral-500 sm:inline">
              SUPPLY CHAIN OS
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-50/80 p-1">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">{children}</main>

      <footer className="border-t border-neutral-200/80 bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 font-mono text-[11px] text-neutral-400 sm:px-6">
          <span>DUNDER MIFFLIN LOGISTICS · CP1</span>
          <span>SDG 09 · 12 · 13 // REAL-TIME TELEMETRY</span>
        </div>
      </footer>
    </div>
  );
}
