import { SkeletonList } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-6">
      <SkeletonList rows={5} label="Loading tutor profile" />
    </div>
  );
}
