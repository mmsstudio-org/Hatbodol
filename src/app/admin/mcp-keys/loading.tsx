import { SkeletonBlock, SkeletonTable } from "@/components/ui";

export default function Loading() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2" aria-hidden>
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <SkeletonTable rows={4} columns={4} label="Loading MCP keys" />
    </div>
  );
}
