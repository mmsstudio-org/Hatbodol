import { SkeletonAuthCard } from "@/components/ui";

export default function Loading() {
  return (
    <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
      <div aria-hidden className="absolute inset-0 bg-black/50" />
      <div className="relative w-full rounded-lg border border-line bg-surface p-5 shadow-xl sm:w-[440px]">
        <SkeletonAuthCard otp label="Loading two-step setup" />
      </div>
    </div>
  );
}
