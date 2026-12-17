import { LogOut } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ROLE_BADGE_TONES, useAuth } from '../features/auth/index.js';
import { Badge } from '../shared/ui/Badge.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Ledger', end: true },
  { to: '/inventory', label: 'Inventory', end: false },
  { to: '/simulation', label: 'Live Map', end: false },
];

function navClass({ isActive }) {
  return `inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 ${
    isActive
      ? 'bg-neutral-950 text-white'
      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
  }`;
}

/**
 * Editorial shell showing authenticated user identity, role badge, and sign-out action.
 */
export function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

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
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <nav aria-label="Primary" className="flex items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-50/80 p-1">
              {NAV_ITEMS.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {user && (
              <div className="flex items-center gap-2 pl-1">
                <div className="hidden items-center gap-2 sm:flex">
                  <span className="max-w-[160px] truncate font-mono text-xs text-neutral-600">
                    {user.email}
                  </span>
                  <Badge tone={ROLE_BADGE_TONES[user.role] || 'neutral'}>
                    {user.role.replaceAll('_', ' ')}
                  </Badge>
                </div>
                <span className="sm:hidden">
                  <Badge tone={ROLE_BADGE_TONES[user.role] || 'neutral'}>
                    {user.role.replaceAll('_', ' ')}
                  </Badge>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">
        {children ?? <Outlet />}
      </main>

      <footer className="border-t border-neutral-200/80 bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 font-mono text-[11px] text-neutral-400 sm:px-6">
          <span>DUNDER MIFFLIN LOGISTICS · KARNATAKA</span>
          <span>SDG 09 · 12 · 13 // RBAC TELEMETRY</span>
        </div>
      </footer>
    </div>
  );
}
