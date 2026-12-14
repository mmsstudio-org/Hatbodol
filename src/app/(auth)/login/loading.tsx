import { SkeletonAuthCard } from "@/components/ui";

export default function Loading() {
  return (
    <div className="min-h-screen bg-bg grid place-items-center p-4">
      <div className="w-full rounded-lg border border-line bg-surface p-5 sm:w-[440px]">
        <SkeletonAuthCard label="Loading login" />
      </div>
    </div>
  );
}
