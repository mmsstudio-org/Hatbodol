import { SkeletonBlock, SkeletonCardGrid } from "@/components/ui";

export default function Loading() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2" aria-hidden>
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <SkeletonCardGrid cards={6} image={false} label="Loading modules" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" />
    </div>
  );
}
