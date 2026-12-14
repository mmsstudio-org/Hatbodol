import { SkeletonBlock, SkeletonCardGrid, SkeletonTable } from "@/components/ui";

export default function Loading() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2" aria-hidden>
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <SkeletonCardGrid cards={4} image={false} label="Loading new book totals" className="grid grid-cols-2 gap-3 xl:grid-cols-4" />
      <SkeletonTable rows={6} columns={4} label="Loading inventory" />
    </div>
  );
}
