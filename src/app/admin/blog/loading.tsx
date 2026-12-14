import { SkeletonBlock } from "@/components/ui";

export default function Loading() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2" aria-hidden>
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <div className="grid gap-3 xl:grid-cols-2" aria-busy="true" aria-label="Loading blog posts">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="grid gap-4 rounded-lg border border-line bg-surface p-3 sm:grid-cols-[200px_1fr]" aria-hidden>
            <SkeletonBlock className="aspect-video w-full" />
            <div className="grid content-start gap-2">
              <SkeletonBlock className="h-5 w-3/5" />
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-4/5" />
              <SkeletonBlock className="mt-2 h-9 w-3/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
