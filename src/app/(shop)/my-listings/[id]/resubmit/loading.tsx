import { SkeletonForm } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-6">
      <SkeletonForm fields={5} label="Loading listing" />
    </div>
  );
}
