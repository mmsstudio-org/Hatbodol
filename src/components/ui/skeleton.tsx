import type { CSSProperties } from "react";

type SkeletonProps = {
  className?: string;
  style?: CSSProperties;
};

/**
 * One shimmer system for the whole app.
 *
 * The moving highlight is defined in globals.css with theme variables, so
 * the same shapes work in Light, Gray and Dark without component changes.
 * Decorative blocks are hidden from assistive technology; each composed
 * skeleton exposes one busy region with a plain-language label instead.
 */
export function SkeletonBlock({ className = "h-4 w-full", style }: SkeletonProps) {
  return (
    <div
      aria-hidden
      style={style}
      className={`skeleton-shimmer shrink-0 rounded ${className}`}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className = "",
}: {
  lines?: number;
  className?: string;
}) {
  const widths = ["w-full", "w-11/12", "w-4/5", "w-3/5", "w-2/3"];
  return (
    <div className={`grid gap-2 ${className}`} aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <SkeletonBlock
          key={i}
          className={`h-4 ${i === lines - 1 ? widths[Math.min(i + 2, widths.length - 1)] : widths[i % widths.length]}`}
        />
      ))}
    </div>
  );
}

export function SkeletonInline({ className = "h-4 w-32", style }: SkeletonProps) {
  // Rendered as a single inline-level element so it stays valid HTML when
  // placed inside a <p> (a nested <div> there triggers a hydration error).
  return (
    <span
      aria-hidden
      style={style}
      className={`skeleton-shimmer inline-block shrink-0 rounded align-middle ${className}`}
    />
  );
}

export function SkeletonAvatarRow({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <SkeletonBlock className={`${compact ? "h-10 w-10" : "h-12 w-12"} rounded-full`} />
      <div className="grid flex-1 gap-2">
        <SkeletonBlock className="h-4 w-2/5" />
        <SkeletonBlock className="h-3.5 w-3/5" />
      </div>
      <SkeletonBlock className="hidden h-8 w-20 rounded-md sm:block" />
    </div>
  );
}

export function SkeletonCard({
  image = true,
  imageAspect = "aspect-[4/3]",
}: {
  image?: boolean;
  imageAspect?: string;
}) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-line bg-surface"
      aria-hidden
    >
      {image && <SkeletonBlock className={`${imageAspect} w-full rounded-none`} />}
      <div className="grid gap-2 p-3">
        <SkeletonBlock className="h-4 w-4/5" />
        <SkeletonBlock className="h-3.5 w-3/5" />
        <div className="flex items-center justify-between gap-3 pt-1">
          <SkeletonBlock className="h-5 w-1/3" />
          <SkeletonBlock className="h-6 w-14 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonCardGrid({
  cards = 6,
  label = "Loading",
  className = "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3",
  image = true,
  imageAspect,
}: {
  cards?: number;
  label?: string;
  className?: string;
  image?: boolean;
  imageAspect?: string;
}) {
  return (
    <div className={className} aria-busy="true" aria-label={label}>
      {Array.from({ length: cards }, (_, i) => (
        <SkeletonCard key={i} image={image} imageAspect={imageAspect} />
      ))}
    </div>
  );
}

export function SkeletonList({
  rows = 4,
  label = "Loading",
  avatar = false,
}: {
  rows?: number;
  label?: string;
  avatar?: boolean;
}) {
  return (
    <div className="grid gap-3 py-2" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="grid gap-3 rounded-lg border border-line bg-surface p-4"
          aria-hidden
        >
          {avatar ? (
            <SkeletonAvatarRow />
          ) : (
            <>
              <SkeletonBlock className="h-4 w-2/5" />
              <SkeletonBlock className="h-4 w-4/5" />
              <SkeletonBlock className="h-4 w-3/5" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({
  rows = 5,
  columns = 4,
  label = "Loading",
  className = "",
}: {
  rows?: number;
  columns?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-lg border border-line bg-surface ${className}`}
      aria-busy="true"
      aria-label={label}
    >
      <div
        className="grid gap-3 border-b border-line bg-surface2 px-4 py-3"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        aria-hidden
      >
        {Array.from({ length: columns }, (_, i) => (
          <SkeletonBlock key={i} className={`h-3.5 ${i === 0 ? "w-3/5" : "w-2/5"}`} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div
          key={row}
          className="grid items-center gap-3 border-b border-line px-4 py-3.5 last:border-b-0"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          aria-hidden
        >
          {Array.from({ length: columns }, (_, col) => (
            <SkeletonBlock
              key={col}
              className={`h-4 ${col === 0 ? "w-4/5" : col === columns - 1 ? "w-1/2" : "w-3/5"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonForm({
  fields = 4,
  label = "Loading",
  className = "",
}: {
  fields?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`grid gap-4 rounded-lg border border-line bg-surface p-4 sm:p-5 ${className}`}
      aria-busy="true"
      aria-label={label}
    >
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="grid gap-2" aria-hidden>
          <SkeletonBlock className={`h-4 ${i % 2 ? "w-32" : "w-40"}`} />
          <SkeletonBlock className="h-11 w-full rounded-lg" />
        </div>
      ))}
      <div className="flex flex-wrap gap-2 pt-1" aria-hidden>
        <SkeletonBlock className="h-11 w-32 rounded-md" />
        <SkeletonBlock className="h-11 w-24 rounded-md" />
      </div>
    </div>
  );
}

export function SkeletonProfile({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label={label}>
      <section className="rounded-lg border border-line bg-surface p-4 sm:p-5" aria-hidden>
        <div className="flex flex-wrap items-center gap-4">
          <SkeletonBlock className="h-20 w-20 rounded-full" />
          <div className="grid min-w-0 flex-1 gap-2">
            <SkeletonBlock className="h-6 w-48" />
            <SkeletonBlock className="h-4 w-64" />
            <SkeletonBlock className="h-6 w-36 rounded-full" />
          </div>
          <SkeletonBlock className="h-11 w-32 rounded-md" />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="grid gap-2 rounded-lg bg-surface2 p-3">
              <SkeletonBlock className="h-7 w-14" />
              <SkeletonBlock className="h-3.5 w-20" />
            </div>
          ))}
        </div>
      </section>
      <SkeletonCardGrid cards={4} label={label} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" />
    </div>
  );
}

export function SkeletonArticle({ label = "Loading" }: { label?: string }) {
  return (
    <article className="grid gap-5" aria-busy="true" aria-label={label}>
      <div className="grid gap-3" aria-hidden>
        <SkeletonBlock className="h-6 w-28 rounded-full" />
        <SkeletonBlock className="h-9 w-full" />
        <SkeletonBlock className="h-9 w-3/4" />
        <div className="flex items-center gap-3 pt-1">
          <SkeletonBlock className="h-10 w-10 rounded-full" />
          <div className="grid gap-2">
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="h-3.5 w-44" />
          </div>
        </div>
      </div>
      <SkeletonBlock className="aspect-[16/9] w-full rounded-lg" />
      <div className="grid gap-5" aria-hidden>
        <SkeletonText lines={5} />
        <SkeletonBlock className="h-7 w-2/5" />
        <SkeletonText lines={6} />
        <SkeletonText lines={4} />
      </div>
    </article>
  );
}

export function SkeletonDetail({ label = "Loading" }: { label?: string }) {
  return (
    <div
      className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]"
      aria-busy="true"
      aria-label={label}
    >
      <div className="grid content-start gap-3" aria-hidden>
        <SkeletonBlock className="aspect-[4/3] w-full rounded-lg" />
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <SkeletonBlock key={i} className="aspect-[4/3] w-full rounded-md" />
          ))}
        </div>
      </div>
      <div className="grid content-start gap-4" aria-hidden>
        <div className="grid gap-2">
          <SkeletonBlock className="h-6 w-28 rounded-full" />
          <SkeletonBlock className="h-8 w-full" />
          <SkeletonBlock className="h-8 w-3/4" />
          <SkeletonBlock className="h-7 w-36" />
        </div>
        <div className="grid gap-3 rounded-lg border border-line bg-surface p-4">
          <SkeletonAvatarRow />
          <SkeletonText lines={3} />
          <SkeletonBlock className="h-11 w-full rounded-md" />
          <SkeletonBlock className="h-11 w-full rounded-md" />
        </div>
        <div className="grid gap-2 rounded-lg border border-line bg-surface p-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex justify-between gap-4">
              <SkeletonBlock className="h-4 w-28" />
              <SkeletonBlock className="h-4 w-36" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkeletonDashboard({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label={label}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="grid gap-0.5 rounded-lg border border-line bg-surface px-3 py-2.5">
            <SkeletonBlock className="h-[30px] w-3/4" />
            <SkeletonBlock className="h-7 w-16" />
            <SkeletonBlock className="h-[15px] w-20" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]" aria-hidden>
        <div className="grid gap-3 rounded-lg border border-line bg-surface p-4">
          <SkeletonBlock className="h-5 w-44" />
          <div className="flex h-48 items-end gap-2 pt-4">
            {[42, 68, 54, 82, 61, 92, 74, 88, 66, 96, 78, 86].map((height, i) => (
              <SkeletonBlock
                key={i}
                className="min-w-0 flex-1 rounded-t-md"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
        <div className="grid content-start gap-3 rounded-lg border border-line bg-surface p-4">
          <SkeletonBlock className="h-5 w-36" />
          {Array.from({ length: 5 }, (_, i) => (
            <SkeletonAvatarRow key={i} compact />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkeletonSettings({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label={label}>
      <div className="flex gap-2 overflow-hidden" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonBlock key={i} className="h-9 w-28 rounded-full" />
        ))}
      </div>
      <div className="columns-1 gap-4 lg:columns-2" aria-hidden>
        {[4, 3, 5, 3].map((fields, card) => (
          <section
            key={card}
            className="mb-4 grid break-inside-avoid gap-4 rounded-lg border border-line bg-surface p-4 sm:p-5"
          >
            <div className="grid gap-2">
              <SkeletonBlock className="h-5 w-44" />
              <SkeletonBlock className="h-3.5 w-3/4" />
            </div>
            {Array.from({ length: fields }, (_, i) => (
              <div key={i} className="grid gap-2">
                <SkeletonBlock className={`h-4 ${i % 2 ? "w-36" : "w-48"}`} />
                <SkeletonBlock className="h-11 w-full rounded-lg" />
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

export function SkeletonDocs({ label = "Loading" }: { label?: string }) {
  return (
    <div
      className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]"
      aria-busy="true"
      aria-label={label}
    >
      <aside className="hidden content-start gap-2 lg:grid" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <SkeletonBlock key={i} className={`h-9 rounded-md ${i % 3 === 0 ? "w-full" : "w-4/5"}`} />
        ))}
      </aside>
      <div className="grid content-start gap-5" aria-hidden>
        <SkeletonBlock className="h-8 w-2/5" />
        <SkeletonText lines={5} />
        <SkeletonBlock className="h-7 w-1/3" />
        <SkeletonTable rows={4} columns={3} label={label} />
        <SkeletonText lines={6} />
      </div>
    </div>
  );
}

export function SkeletonAuthCard({
  label = "Loading",
  otp = false,
}: {
  label?: string;
  otp?: boolean;
}) {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label={label}>
      <div className="grid justify-items-center gap-3 text-center">
        <SkeletonBlock className="h-14 w-14 rounded-lg" />
        <SkeletonBlock className="h-7 w-52" />
        <SkeletonBlock className="h-4 w-64" />
      </div>
      {otp ? (
        <>
          <SkeletonBlock className="mx-auto aspect-square w-44 rounded-lg" />
          <SkeletonBlock className="h-11 w-full rounded-lg" />
        </>
      ) : (
        <>
          <SkeletonBlock className="h-11 w-full rounded-lg" />
          <SkeletonBlock className="h-11 w-full rounded-lg" />
        </>
      )}
      <SkeletonBlock className="h-11 w-full rounded-md" />
      <SkeletonBlock className="mx-auto h-4 w-48" />
    </div>
  );
}

export function SkeletonChips({
  count = 5,
  label = "Loading",
}: {
  count?: number;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" aria-busy="true" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonBlock key={i} className={`h-9 rounded-full ${i % 2 ? "w-24" : "w-32"}`} />
      ))}
    </div>
  );
}

export function SkeletonModalList({
  rows = 3,
  label = "Loading",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div className="grid gap-2" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="rounded-lg border border-line bg-surface p-3"
          aria-hidden
        >
          <SkeletonAvatarRow compact />
        </div>
      ))}
    </div>
  );
}
