import { Link } from 'react-router-dom';

export const AUTH_INPUT_CLASS =
  'min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none disabled:opacity-50';

export const AUTH_PRIMARY_BTN_CLASS =
  'inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-neutral-950 px-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-50';

export const AUTH_SECONDARY_BTN_CLASS =
  'inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Editorial minimalist authentication card wrapper (360px+ responsive).
 */
export function AuthShell({ tag = 'SECURITY', title, subtitle, error, notice, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#fafafa] px-4 py-10 text-neutral-950">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold tracking-tight text-neutral-950"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 font-mono text-[11px] font-semibold text-white">
              DM
            </span>
            <span>Dunder Mifflin</span>
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-400">
            {tag}
          </span>
        </div>

        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-[0_1px_3px_rgba(10,10,10,0.04)] sm:p-7">
          <header className="space-y-1">
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-neutral-950">{title}</h1>
            {subtitle && <p className="text-sm text-neutral-500">{subtitle}</p>}
          </header>

          {notice && (
            <p
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
            >
              {notice}
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </p>
          )}

          <div className="mt-5">{children}</div>
        </section>

        {footer && <div className="text-center text-sm text-neutral-600">{footer}</div>}
      </div>
    </div>
  );
}
