// HatBodol — gate a whole page or section behind a module flag.
// Client-side: it reads the shared /api/modules flags, so turning a
// flag ON or OFF in the admin panel changes every gated page at once
// without a rebuild. While flags load, a neutral shimmer skeleton
// renders instead of the gated content, so a module never flashes
// on first paint and the page never sits blank.

"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useT2 } from "@/lib/i18n";
import {
  Btn,
  Empty,
  SkeletonBlock,
  SkeletonCardGrid,
  SkeletonChips,
  SkeletonDetail,
} from "@/components/ui";
import { isModuleOn, useModulesState } from "@/lib/modules-client";

export default function ModuleGate({
  moduleKey,
  children,
  variant = "list",
}: {
  moduleKey: string;
  children: ReactNode;
  variant?: "list" | "detail";
}) {
  const x = useT2();
  const { modules, isError: hookError, refetch } = useModulesState();
  // Books is always on: never gate it behind a loading/error state.
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (modules !== null || hookError) return;
    const t = setTimeout(() => setTimedOut(true), 12000);
    return () => clearTimeout(t);
  }, [modules, hookError]);

  if (moduleKey === "books") return <>{children}</>;

  if (hookError || (modules === null && timedOut)) {
    return (
      <div className="container py-10">
        <Empty
          icon="TriangleAlert"
          title={x("বিভাগ লোড হয়নি", "Section did not load")}
          text={x(
            "তথ্য আনতে সমস্যা হয়েছে। আবার চেষ্টা করুন।",
            "Something went wrong while loading. Please try again.",
          )}
          action={
            <Btn
              size="sm"
              v="secondary"
              onClick={() => {
                setTimedOut(false);
                void refetch();
              }}
            >
              {x("আবার চেষ্টা", "Retry")}
            </Btn>
          }
        />
      </div>
    );
  }

  if (modules === null) {
    return (
      <div className="container py-4 md:py-6">
        {variant === "detail" ? (
          <SkeletonDetail label={x("বিজ্ঞাপন লোড হচ্ছে", "Loading listing")} />
        ) : (
          <div className="grid gap-4">
            <div className="grid gap-2" aria-hidden>
              <SkeletonBlock className="h-8 w-56" />
              <SkeletonBlock className="h-4 w-72" />
            </div>
            <SkeletonChips
              count={5}
              label={x("বিভাগ লোড হচ্ছে", "Loading sections")}
            />
            <SkeletonCardGrid
              cards={6}
              label={x("বিজ্ঞাপন লোড হচ্ছে", "Loading listings")}
              className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4"
            />
          </div>
        )}
      </div>
    );
  }
  if (!isModuleOn(modules, moduleKey)) {
    return (
      <div className="container py-10">
        <Empty
          icon="Clock"
          title={x("শীঘ্রই আসছে", "Coming soon")}
          text={x(
            "এই বিভাগটি এখনো চালু হয়নি। প্রশাসক চালু করলে এখানে দেখা যাবে।",
            "This section is not live yet. It will appear here once an admin turns it on.",
          )}
        />
      </div>
    );
  }
  return <>{children}</>;
}
