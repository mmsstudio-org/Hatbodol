// HatBadal — profile page skeleton, shaped like the real page:
// identity header with stats, verification and quick links row,
// favorites grid, then the two settings column stacks.

import { SkeletonBlock } from "@/components/ui";

function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
      <SkeletonBlock className="h-5 w-36 max-w-full" />
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonBlock key={i} className="h-11 w-full rounded-lg" />
      ))}
    </div>
  );
}

export default function ProfileSkeleton({ label }: { label: string }) {
  return (
    <div className="grid gap-5" aria-busy="true" aria-label={label}>
      <div aria-hidden className="grid gap-5">
        <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 overflow-hidden">
          <div className="flex flex-wrap items-center gap-4">
            <SkeletonBlock className="h-[72px] w-[72px] rounded-full" />
            <div className="grid min-w-0 flex-1 gap-2">
              <SkeletonBlock className="h-7 w-48 max-w-full" />
              <SkeletonBlock className="h-4 w-64 max-w-full" />
              <SkeletonBlock className="h-6 w-36 max-w-full rounded-full" />
            </div>
            <SkeletonBlock className="h-11 w-28 max-w-full rounded-md" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="grid gap-2 rounded-lg bg-surface2 p-3">
                <SkeletonBlock className="h-7 w-14" />
                <SkeletonBlock className="h-3.5 w-20" />
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <CardSkeleton rows={2} />
          <CardSkeleton rows={3} />
        </div>

        <section className="grid gap-3">
          <SkeletonBlock className="h-6 w-40" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="grid gap-2">
                <SkeletonBlock className="aspect-video w-full rounded-lg" />
                <SkeletonBlock className="h-4 w-3/4" />
                <SkeletonBlock className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </section>

        <SkeletonBlock className="h-8 w-32" />
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <div className="grid gap-5">
            <CardSkeleton rows={4} />
            <CardSkeleton rows={3} />
          </div>
          <div className="grid gap-5">
            <CardSkeleton rows={3} />
            <CardSkeleton rows={3} />
          </div>
        </div>
      </div>
    </div>
  );
}
