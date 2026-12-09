import { Suspense } from "react";
import ModuleGate from "@/components/site/ModuleGate";
import ModuleDetailClient from "@/app/(shop)/_components/ModuleDetailClient";
import ListingSkeleton from "@/app/(shop)/listing/[id]/_components/ListingSkeleton";

// Dynamic, DB-backed page; renders on every request instead of
// being prerendered (same reason as /listing/[id]).
export const instant = false;

export default async function ModuleDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return (
    <ModuleGate moduleKey="household_items">
      <Suspense fallback={<ListingSkeleton />}>
        <ModuleDetailClient moduleKey="household_items" id={id} />
      </Suspense>
    </ModuleGate>
  );
}
