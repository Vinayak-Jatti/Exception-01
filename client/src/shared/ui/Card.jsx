export function Card({ children, className = '' }) {
  return (
    <section
      className={`rounded-2xl border border-slate-200/75 bg-white/75 backdrop-blur-md shadow-[0_8px_30px_rgb(15,23,42,0.04)] transition-all duration-200 ${className}`}
    >
      {children}
    </section>
  );
}
