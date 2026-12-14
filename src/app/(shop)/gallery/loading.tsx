import { SkeletonBlock, SkeletonCardGrid, SkeletonChips } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <div className="grid gap-2" aria-hidden>
          <SkeletonBlock className="h-8 w-56" />
          <SkeletonBlock className="h-4 w-72" />
        </div>
        <SkeletonChips count={5} label="Loading gallery" />
        <SkeletonCardGrid imageAspect="aspect-video" cards={9} label="Loading gallery" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />
      </div>
    </div>
  );
}
