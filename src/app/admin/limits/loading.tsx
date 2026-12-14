import { SkeletonBlock, SkeletonForm, SkeletonTable } from "@/components/ui";

export default function Loading() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2" aria-hidden>
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <SkeletonTable rows={5} columns={4} label="Loading limits" />
      <SkeletonForm fields={2} label="Loading trusted user rule" />
    </div>
  );
}
