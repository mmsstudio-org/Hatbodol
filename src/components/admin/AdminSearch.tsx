"use client";

// Global admin search (14 Dec 2026): one box in the admin header
// that finds admin sections and Site Settings sections/fields.
// Results are permission-filtered with the same rules as the
// sidebar, so a plain Admin never sees Site Settings, Docs, MCP
// Keys or Roles entries they cannot open. Ctrl/Cmd+K focuses.

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import { ADMIN_NAV } from "./admin-nav";
import {
  EXTRA_SEARCH_ENTRIES,
  SETTINGS_SEARCH_ENTRIES,
} from "./admin-search-index";
import { settingsPage } from "@/lib/settings-pages";

type Entry = {
  id: string;
  title: [string, string];
  hint: [string, string];
  href: string;
  icon: string;
  keywords: string;
};

export default function AdminSearch({
  permissions,
  isSuperAdmin,
}: {
  permissions: string[];
  isSuperAdmin: boolean;
}) {
  const x = useT2();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const entries = useMemo<Entry[]>(() => {
    const nav: Entry[] = ADMIN_NAV.filter((n) => {
      if (n.superOnly) return isSuperAdmin;
      if (!n.permission) return true;
      const wanted = Array.isArray(n.permission) ? n.permission : [n.permission];
      return wanted.some((p) => permissions.includes(p));
    }).map((n) => ({
      id: `nav:${n.href}`,
      title: n.label,
      hint: ["অ্যাডমিন বিভাগ", "Admin section"],
      href: n.href,
      icon: n.icon,
      keywords: `${n.label[0]} ${n.label[1]} ${n.href}`,
    }));
    const settings: Entry[] = SETTINGS_SEARCH_ENTRIES.filter(
      (s) =>
        permissions.includes(
          s.segment === "BASIC"
            ? "site_settings.basic"
            : "site_settings.technical",
        ) &&
        // The Technical payment-methods card renders only without
        // basic access; with it, methods live in Donations.
        !(
          s.id === "donation-methods" &&
          permissions.includes("site_settings.basic")
        ),
    ).map((s) => ({
      id: `settings:${s.id}`,
      title: [s.titleBn, s.titleEn],
      hint: [
        `সাইট সেটিংস · ${settingsPage(s.page).titleBn}`,
        `Site Settings · ${settingsPage(s.page).titleEn}`,
      ],
      href: `${settingsPage(s.page).href}#settings-${s.id}`,
      icon: "Settings",
      keywords: `${s.titleBn} ${s.titleEn} ${s.keywords}`,
    }));
    const extra: Entry[] = EXTRA_SEARCH_ENTRIES.filter((e) =>
      permissions.includes(e.permission),
    ).map((e) => ({
      id: `extra:${e.id}`,
      title: [e.titleBn, e.titleEn],
      hint: [e.hintBn, e.hintEn],
      href: e.href,
      icon: e.icon,
      keywords: `${e.titleBn} ${e.titleEn} ${e.keywords}`,
    }));
    return [...nav, ...extra, ...settings];
  }, [permissions, isSuperAdmin]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 8);
    return entries
      .filter((e) => e.keywords.toLowerCase().includes(q))
      .slice(0, 10);
  }, [entries, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const go = (entry: Entry) => {
    setOpen(false);
    setQuery("");
    router.push(entry.href);
    // Same-page hash jumps do not scroll after client navigation
    // when already on settings; nudge the target into view.
    if (entry.href.includes("#")) {
      const id = entry.href.split("#")[1];
      window.setTimeout(() => {
        document
          .getElementById(id)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 350);
    }
  };

  return (
    <div ref={boxRef} className="relative min-w-0 flex-1 md:w-64 md:flex-none lg:w-80 xl:w-96">
      <label className="sr-only" htmlFor="admin-global-search">
        {x("অ্যাডমিনে খুঁজুন", "Search admin")}
      </label>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
        <Icon n="Search" s={16} />
      </span>
      <input
        id="admin-global-search"
        ref={inputRef}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            go(results[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
            inputRef.current?.blur();
          }
        }}
        placeholder={x(
          "বিভাগ বা সেটিং খুঁজুন…",
          "Search sections or settings…",
        )}
        className="h-10 w-full rounded-[6px] border border-line bg-surface2 pl-9 pr-14 text-[13.5px] outline-none focus:border-accent"
        role="combobox"
        aria-expanded={open}
        aria-controls="admin-search-results"
        autoComplete="off"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-surface px-1.5 text-[11px] text-muted sm:block">
        Ctrl K
      </kbd>
      {open && (
        <div
          id="admin-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-lg border border-line bg-surface shadow-lg"
        >
          {results.length === 0 ? (
            <p className="px-3 py-3 text-[13px] text-muted">
              {x("কিছু পাওয়া যায়নি", "Nothing found")}
            </p>
          ) : (
            results.map((entry, i) => (
              <button
                key={entry.id}
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(entry)}
                className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13.5px] ${
                  i === active ? "bg-accent-s" : ""
                }`}
              >
                <Icon n={entry.icon} s={16} />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {x(entry.title[0], entry.title[1])}
                </span>
                <span className="shrink-0 text-[11.5px] text-muted">
                  {x(entry.hint[0], entry.hint[1])}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
