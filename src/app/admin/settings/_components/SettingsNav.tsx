"use client";

// HatBadal — sticky grouped section index for admin settings:
// chips smooth-scroll to each card, scroll-spy highlights the
// current one. Split out of AdminSettings.tsx.

import { Icon } from "@/components/ui";
import type { SettingsSection } from "./settings-labels";
import { SECTION_GROUPS } from "./settings-sections";
import type { SettingsPageId } from "@/lib/settings-pages";

export interface SettingsNavProps {
  x: (bn: string, en: string) => string;
  page: SettingsPageId;
  visibleById: Map<string, SettingsSection>;
  access: { basic: boolean; technical: boolean };
  activeSection: string | null;
  scrollToSection: (id: string) => void;
}

export default function SettingsNav({
  x,
  page,
  visibleById,
  access,
  activeSection,
  scrollToSection,
}: SettingsNavProps) {
  // Sticky grouped section index: chips smooth-scroll to each
  // card, scroll-spy highlights the current one. Remote Config
  // documentation is marked as docs and links to the bottom card.
  return (
      <nav
        aria-label={x("সেটিংস অংশ", "Settings sections")}
        className="sticky top-14 lg:top-16 z-20 mb-3 max-h-32 overflow-y-auto rounded-lg bg-surface border border-line px-2 py-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1"
      >
        {SECTION_GROUPS.filter((group) => group.page === page).map((group) => {
          const sections = group.sectionIds
            .map((id) => visibleById.get(id))
            .filter((section) => section !== undefined);
          const showRemoteConfig =
            group.id === "maintenance" && access.technical;
          if (sections.length === 0 && !showRemoteConfig) return null;
          return (
            <span key={group.id} className="contents">
              <span className="text-[10px] font-bold uppercase tracking-wide text-muted pl-1">
                {x(group.titleBn, group.titleEn)}
              </span>
              {sections.map((section) => {
                const active = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => scrollToSection(section.id)}
                    className={`min-h-7 px-2 py-0.5 rounded-full border text-[12px] leading-tight cursor-pointer ${
                      active
                        ? "border-accent bg-accent text-accent-c font-semibold"
                        : "border-line bg-surface2 font-medium hover:border-accent"
                    }`}
                  >
                    {x(section.titleBn, section.titleEn)}
                  </button>
                );
              })}
              {showRemoteConfig && (
                <button
                  type="button"
                  aria-current={
                    activeSection === "remote-config" ? "true" : undefined
                  }
                  onClick={() => scrollToSection("remote-config")}
                  className={`min-h-7 px-2 py-0.5 rounded-full border text-[12px] leading-tight cursor-pointer inline-flex items-center gap-1 ${
                    activeSection === "remote-config"
                      ? "border-accent bg-accent text-accent-c font-semibold"
                      : "border-dashed border-accent bg-surface2 font-medium hover:border-accent"
                  }`}
                >
                  <Icon n="BookOpen" s={12} />
                  {x("Remote Config", "Remote Config")}
                  <span className="text-[9px] font-bold uppercase tracking-wide rounded-full border border-current px-1">
                    Docs
                  </span>
                </button>
              )}
            </span>
          );
        })}
      </nav>
  );
}
