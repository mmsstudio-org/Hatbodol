// HatBodol — gate a whole page or section behind a module flag.
// Client-side: it reads the shared /api/modules flags, so turning a
// flag ON or OFF in the admin panel changes every gated page at once
// without a rebuild. While flags load, nothing renders (a gated
// module must never flash on first paint).

"use client";

import type { ReactNode } from "react";
import { useT2 } from "@/lib/i18n";
import { Empty } from "@/components/ui";
import { isModuleOn, useModules } from "@/lib/modules-client";

export default function ModuleGate({
  moduleKey,
  children,
}: {
  moduleKey: string;
  children: ReactNode;
}) {
  const x = useT2();
  const modules = useModules();

  if (modules === null) return null;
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
