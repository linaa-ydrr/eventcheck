export default function Skeleton({ className = '' }) {
  return <div aria-hidden className={`animate-pulse rounded-lg bg-ink/10 ${className}`} />;
}

export function SkeletonList({ count = 3, itemClassName = 'h-24', className = 'space-y-4' }) {
  return (
    <div role="status" aria-label="Chargement" className={className}>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={itemClassName} />
      ))}
    </div>
  );
}
