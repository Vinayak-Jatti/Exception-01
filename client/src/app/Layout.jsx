import { Link } from 'react-router-dom';

export function Layout({ children }) {
  return (
    <div className="min-h-screen bg-[#fafafa] text-neutral-950">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold tracking-tight text-neutral-950 transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          >
            <span className="h-2 w-2 rounded-full bg-neutral-950" aria-hidden="true" />
            <span>Dunder Mifflin</span>
            <span className="font-normal text-neutral-400">/</span>
            <span className="font-normal text-neutral-600">Supply Chain</span>
          </Link>
          <span className="font-mono text-xs text-neutral-500">CP1 · LIVE</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
