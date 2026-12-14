import { SkeletonBlock, SkeletonForm, SkeletonText } from "@/components/ui";

export default function Loading() {
  return (
    <div className="min-h-screen bg-bg">
      <div className="container py-6 md:py-10">
        <div className="grid gap-6 md:gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="hidden content-start gap-5 pt-2 lg:grid" aria-hidden>
            <SkeletonBlock className="h-14 w-14 rounded-lg" />
            <SkeletonBlock className="h-10 w-64" />
            <SkeletonText lines={3} />
          </div>
          <SkeletonForm fields={4} label="Loading onboarding" />
        </div>
      </div>
    </div>
  );
}
