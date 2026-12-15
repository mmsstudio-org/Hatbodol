"use client";

// HatBodol — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useLang, useT2 } from "@/lib/i18n";
import { isModuleOn, useModulesState } from "@/lib/modules-client";
import { Badge, Btn, Icon, SkeletonBlock, SkeletonInline } from "@/components/ui";
import { cardClass } from "./settings-shared";

/* ---------- Modules ---------- */

export function ModulesCard() {
  const x = useT2();
  const lang = useLang();
  const { modules, isPending, isError, refetch } = useModulesState();
  return (
    <section className={cardClass} aria-labelledby="settings-modules">
      <h3 id="settings-modules" className="font-bold">
        {x("আরও সেবা", "More services")}
      </h3>
      {isPending ? (
        <div
          className="grid gap-2"
          aria-busy="true"
          aria-label={x("সেবার তালিকা লোড হচ্ছে", "Loading services")}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center justify-between gap-3" aria-hidden>
              <SkeletonInline className="h-4 w-36" />
              <SkeletonBlock className="h-6 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : isError || !modules ? (
        <div className="grid gap-2 justify-items-start">
          <p className="text-[13px] text-bad" role="alert">
            {x(
              "সেবার তালিকা লোড করা যায়নি।",
              "The service list could not be loaded.",
            )}
          </p>
          <Btn v="secondary" size="sm" onClick={() => void refetch()}>
            {x("আবার চেষ্টা করুন", "Try again")}
          </Btn>
        </div>
      ) : modules.length === 0 ? (
        <p className="text-[13px] text-muted">
          {x("এখনো কোনো সেবা নেই।", "No services yet.")}
        </p>
      ) : (
        <div className="grid gap-2">
          {modules.map((m) => (
            <div key={m.key} className="flex justify-between items-center gap-3">
              <span className="flex gap-2 items-center text-[14px]">
                <Icon n="BookOpen" s={18} />
                {lang === "bn" ? m.labelBn : m.labelEn}
              </span>
              {isModuleOn(modules, m.key) ? (
                <Badge t="ok">{x("চালু", "On")}</Badge>
              ) : (
                <Badge t="warn" icon="EyeOff">
                  {x("শীঘ্রই", "Soon")}
                </Badge>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="text-[12px] text-muted">
        {x(
          "শুধু চালু থাকা সেবাগুলো এখানে দেখা যায়।",
          "Only services that are switched on appear here.",
        )}
      </p>
    </section>
  );
}
