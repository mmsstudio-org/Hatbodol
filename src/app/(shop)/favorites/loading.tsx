import { SkeletonBlock, SkeletonCardGrid } from "@/components/ui";

export default function Loading() {
  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <SkeletonBlock className="h-8 w-52" />
        <SkeletonCardGrid
          cards={8}
          label="প্রিয় তালিকা লোড হচ্ছে · Loading favorites"
          className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4"
        />
      </div>
    </div>
  );
}
