import { SkeletonCardGrid } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-6">
      <SkeletonCardGrid cards={6} label="Loading tutors" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />
    </div>
  );
}
