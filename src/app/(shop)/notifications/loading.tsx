import { SkeletonBlock, SkeletonList } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <SkeletonBlock className="h-8 w-52" />
        <SkeletonList rows={5} avatar label="Loading notifications" />
      </div>
    </div>
  );
}
