import type { Metadata } from "next";
import { Suspense } from "react";
import ResubmitClient from "./_components/ResubmitClient";
import { SkeletonForm } from "@/components/ui";

export const metadata: Metadata = {
  title: "ঠিক করে আবার পাঠান · Fix and resubmit · হাতবদল",
};

export const instant = false;

export default async function ResubmitPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return (
    <Suspense
      fallback={
        <div className="container py-6">
          <SkeletonForm fields={5} label="Loading listing" />
        </div>
      }
    >
      <ResubmitClient id={id} />
    </Suspense>
  );
}
