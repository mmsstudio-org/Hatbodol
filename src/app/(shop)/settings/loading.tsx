import { SkeletonBlock, SkeletonForm, SkeletonList } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <SkeletonBlock className="h-8 w-48" />
        <SkeletonForm fields={4} label="Loading settings" />
        <SkeletonList rows={3} avatar label="Loading settings" />
      </div>
    </div>
  );
}
