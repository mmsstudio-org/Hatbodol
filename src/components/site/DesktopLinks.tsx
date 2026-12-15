// HatBodol — desktop nav: primary links plus a Modules dropdown.
// The dropdown opens on hover (desktop) and on click (touch /
// keyboard), and lists Books plus every module whose flag is ON,
// so it never leaks an OFF module.

"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import { MODULES, NAV } from "./nav-config";
import { MenuItem, useHoverMenu } from "./HoverMenu";
import { useIsActive } from "./useIsActive";
import { isModuleOn, useModules } from "@/lib/modules-client";

function ModulesDropdown() {
  const x = useT2();
  const isActive = useIsActive();
  const { open, mounted, visible: menuVisible, setOpen, show, hideSoon } = useHoverMenu();
  const modules = useModules();
  const visible = MODULES.filter(
    (m) => !m.module || isModuleOn(modules, m.module),
  );
  const active = visible.some((m) => isActive(m.href));
  return (
    <div className="relative" onMouseEnter={show} onMouseLeave={hideSoon}>
      <button
        type="button"
        aria-label={x("আরও", "More")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`px-3 h-10 flex items-center gap-1 rounded-[6px] transition-colors cursor-pointer ${
          open || active
            ? "text-accent font-semibold bg-accent-s"
            : "text-ink hover:bg-surface2"
        }`}
      >
        <Icon n="Grid" s={16} />
        {x("আরও", "More")}
        <Icon
          n="ChevronDown"
          s={15}
          c={`text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {mounted && (
        <div
          role="menu"
          onMouseEnter={show}
          onMouseLeave={hideSoon}
          className={`${menuVisible ? "panel-enter" : "panel-exit"} absolute left-0 z-50 mt-1 w-56 bg-surface border border-line rounded-xl shadow-xl p-2 grid gap-0.5`}
        >
          {visible.map((m) => (
            <MenuItem
              key={m.href}
              href={m.href}
              icon={m.icon}
              label={x(m.label[0], m.label[1])}
              onClick={() => setOpen(false)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DesktopLinks() {
  const x = useT2();
  const isActive = useIsActive();
  return (
    <nav className="hidden lg:flex items-center text-[14px] gap-0.5 whitespace-nowrap">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={`px-3 h-10 grid place-items-center rounded-[6px] transition-colors ${
            isActive(n.href)
              ? "text-accent font-semibold bg-accent-s"
              : "text-ink hover:bg-surface2"
          }`}
        >
          {x(n.label[0], n.label[1])}
        </Link>
      ))}
      <ModulesDropdown />
    </nav>
  );
}
