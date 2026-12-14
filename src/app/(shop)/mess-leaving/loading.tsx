import { SkeletonBlock, SkeletonCardGrid, SkeletonChips } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <div className="grid gap-2" aria-hidden>
          <SkeletonBlock className="h-8 w-56" />
          <SkeletonBlock className="h-4 w-72" />
        </div>
        <SkeletonChips count={5} label="Loading mess-leaving bundles" />
        <SkeletonCardGrid cards={8} label="Loading mess-leaving bundles" className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4" />
      </div>
    </div>
  );
}
