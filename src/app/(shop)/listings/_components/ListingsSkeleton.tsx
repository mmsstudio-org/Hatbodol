import {
  SkeletonBlock,
  SkeletonCardGrid,
  SkeletonChips,
} from "@/components/ui";

export default function ListingsSkeleton() {
  return (
    <div className="container py-4 md:py-6" aria-busy="true">
      <div className="grid gap-6 lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="hidden content-start gap-5 border-r border-line pr-5 lg:grid" aria-hidden>
          <SkeletonBlock className="h-5 w-24" />
          <SkeletonChips count={3} label="Loading filters" />
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="h-2 w-full rounded-full" />
          <SkeletonBlock className="h-4 w-20" />
          <SkeletonChips count={4} label="Loading areas" />
        </aside>
        <section className="grid content-start gap-4">
          <div className="grid gap-2" aria-hidden>
            <SkeletonBlock className="h-8 w-72" />
            <SkeletonBlock className="h-4 w-32" />
          </div>
          <SkeletonBlock className="h-11 w-full rounded-lg" />
          <SkeletonChips count={5} label="Loading sections" />
          <SkeletonCardGrid
            cards={8}
            label="Loading listings"
            className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4"
          />
        </section>
      </div>
    </div>
  );
}
