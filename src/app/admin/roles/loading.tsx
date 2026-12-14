import { SkeletonBlock, SkeletonCardGrid } from "@/components/ui";

export default function Loading() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2" aria-hidden>
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <SkeletonCardGrid cards={4} image={false} label="Loading roles" className="grid gap-4 lg:grid-cols-2" />
    </div>
  );
}
