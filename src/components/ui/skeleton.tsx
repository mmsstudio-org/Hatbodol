export function SkeletonList({ rows = 4, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div className="grid gap-3 py-2" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid gap-2 rounded-lg border border-line bg-surface p-4" aria-hidden>
          <div className="h-4 w-2/5 animate-pulse rounded bg-line" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-line" />
          <div className="h-4 w-3/5 animate-pulse rounded bg-line" />
        </div>
      ))}
    </div>
  );
}
