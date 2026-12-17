export function Card({ children, className = '' }) {
  return (
    <section
      className={`rounded-xl border border-neutral-200 bg-white transition-colors duration-150 ${className}`}
    >
      {children}
    </section>
  );
}
