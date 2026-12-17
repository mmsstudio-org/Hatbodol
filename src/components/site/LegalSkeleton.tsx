// HatBadal: loading placeholder for the Privacy and Terms pages.
// Mirrors the LegalDocument layout (container, breadcrumb, title and
// body paragraphs) so the Suspense boundary shows a shaped skeleton
// instead of a blank area while the page reads ?lang= and the
// contact email from Site Settings.

import { SkeletonBlock, SkeletonInline, SkeletonText } from "@/components/ui";

export default function LegalSkeleton() {
  return (
    <div
      className="container pt-8 pb-12 md:pt-12 md:pb-16"
      aria-busy="true"
      aria-label="Loading legal document"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <SkeletonInline className="h-4 w-14" />
        <SkeletonInline className="h-4 w-3" />
        <SkeletonInline className="h-4 w-28" />
        <SkeletonInline className="h-4 w-3" />
        <SkeletonInline className="h-4 w-24" />
      </div>

      <div className="mt-6 grid gap-3">
        <SkeletonBlock className="h-4 w-20" />
        <SkeletonBlock className="h-9 w-2/3 md:h-11" />
        <SkeletonBlock className="h-6 w-40 rounded-full" />
      </div>

      <div className="mt-8 grid gap-6">
        <SkeletonText lines={6} />
        <SkeletonText lines={5} />
        <SkeletonText lines={4} />
      </div>
    </div>
  );
}
