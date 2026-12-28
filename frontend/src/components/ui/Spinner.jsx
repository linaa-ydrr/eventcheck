export default function Spinner({ className = 'size-5' }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

export function PageLoader({ label = 'Chargement…' }) {
  return (
    <div role="status" className="flex min-h-[50vh] items-center justify-center gap-3 text-muted">
      <Spinner className="size-6 text-brand" />
      {label}
    </div>
  );
}
