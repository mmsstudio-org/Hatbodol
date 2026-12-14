import { SkeletonBlock, SkeletonCardGrid, SkeletonChips } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-6">
        <div className="grid gap-4 rounded-lg border border-line bg-surface p-4 sm:p-6" aria-hidden>
          <SkeletonBlock className="h-9 w-3/4" />
          <SkeletonBlock className="h-9 w-1/2" />
          <SkeletonBlock className="h-4 w-2/3" />
          <div className="flex gap-2">
            <SkeletonBlock className="h-11 w-36 rounded-md" />
            <SkeletonBlock className="h-11 w-32 rounded-md" />
          </div>
        </div>
        <SkeletonChips count={6} label="Loading categories" />
        <SkeletonCardGrid cards={6} label="Loading listings" className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4" />
      </div>
    </div>
  );
}
