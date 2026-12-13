import { SkeletonBlock, SkeletonChips, SkeletonForm } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <SkeletonBlock className="h-8 w-48" />
        <SkeletonChips count={5} label="Loading post steps" />
        <SkeletonForm fields={4} label="Loading post form" />
      </div>
    </div>
  );
}
