import { SkeletonArticle } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <SkeletonArticle label="Loading article" />
    </div>
  );
}
