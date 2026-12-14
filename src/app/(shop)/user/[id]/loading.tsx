import { SkeletonProfile } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <SkeletonProfile label="Loading profile" />
    </div>
  );
}
