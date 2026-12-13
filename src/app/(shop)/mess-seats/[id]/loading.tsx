import { SkeletonDetail } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <SkeletonDetail label="Loading listing" />
    </div>
  );
}
