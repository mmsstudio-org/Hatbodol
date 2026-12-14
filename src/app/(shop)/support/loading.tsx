import { SkeletonBlock, SkeletonForm, SkeletonList } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <div className="grid gap-2" aria-hidden>
          <SkeletonBlock className="h-8 w-64" />
          <SkeletonBlock className="h-4 w-80" />
        </div>
        <SkeletonList rows={2} avatar label="Loading payment information" />
        <SkeletonForm fields={3} label="Loading support form" />
      </div>
    </div>
  );
}
