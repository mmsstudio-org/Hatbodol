import { SkeletonBlock, SkeletonChips, SkeletonList } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <SkeletonBlock className="h-8 w-52" />
        <SkeletonChips count={3} label="Loading proposals" />
        <SkeletonList rows={4} avatar label="Loading proposals" />
      </div>
    </div>
  );
}
