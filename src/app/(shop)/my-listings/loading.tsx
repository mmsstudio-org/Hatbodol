import { SkeletonBlock, SkeletonCardGrid, SkeletonChips } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <div className="grid gap-2" aria-hidden>
          <SkeletonBlock className="h-8 w-56" />
          <SkeletonBlock className="h-4 w-72" />
        </div>
        <SkeletonChips count={5} label="Loading my listings" />
        <SkeletonCardGrid cards={4} label="Loading my listings" className="grid gap-4 md:grid-cols-2" />
      </div>
    </div>
  );
}
