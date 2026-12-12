// HatBodol — API documentation viewer (fix batch 4).
// Super Admin only, unless a dynamic role grants
// documentation.view; the API enforces it server-side and a plain
// Admin never sees this page. Only the API reference lives here:
// no plan or setup documents. The whole reference loads once;
// the table of contents smooth-scrolls between sections with no
// reload and no refetch. Desktop gets a sticky TOC sidebar,
// mobile a sticky chip bar on top.

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

interface DocSection {
  id: string;
  title: string;
  html: string;
}

export default function DocsClient() {
  const x = useT2();
  const [active, setActive] = useState<string | null>(null);
  const sectionRefs = useRef<Map<string, HTMLElement>>(new Map());

  const { data, isPending: loading, isError } = useQuery({
    queryKey: ["admin", "docs", "api"],
    queryFn: () =>
      apiGet<{ title: string; sections: DocSection[] }>("/api/admin/docs"),
  });
  const sections = useMemo(() => data?.sections ?? [], [data]);

  // Scroll-spy: highlight the section currently near the top.
  useEffect(() => {
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target.id.replace(/^docs-/, ""));
          }
        }
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    for (const el of sectionRefs.current.values()) observer.observe(el);
    return () => observer.disconnect();
  }, [sections]);

  const jumpTo = (id: string) => {
    setActive(id);
    sectionRefs.current
      .get(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (isError) {
    return (
      <Card className="text-center py-12 grid gap-2 justify-items-center">
        <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
          <Icon n="Lock" s={24} />
        </span>
        <div className="font-serif font-bold text-[17px]">
          {x("প্রবেশাধিকার নেই", "No access")}
        </div>
        <p className="text-[14px] text-muted">
          {x(
            "ডকুমেন্টেশন শুধু Super Admin, অথবা অনুমতি পাওয়া রোল দেখতে পারে।",
            "Documentation is for the Super Admin, or a role granted access.",
          )}
        </p>
      </Card>
    );
  }

  return (
    <div>
      <AdminTitle
        title={x("ডকুমেন্টেশন", "Documentation")}
        sub={x(
          "API রেফারেন্স — সব এন্ডপয়েন্ট ও MCP টুল",
          "API reference: every endpoint and MCP tool",
        )}
      />

      {loading ? (
        <p className="text-[14px] text-muted py-6">
          {x("লোড হচ্ছে…", "Loading…")}
        </p>
      ) : sections.length === 0 ? (
        <p className="text-[14px] text-muted py-6">
          {x("কোনো ডকুমেন্ট পাওয়া যায়নি।", "No documentation found.")}
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[240px_1fr] items-start">
          {/* Mobile: sticky chip bar. Desktop: sticky sidebar TOC. */}
          <div className="lg:sticky lg:top-20">
            <Card className="p-2">
              <nav
                aria-label={x("সূচিপত্র", "Table of contents")}
                className="flex lg:grid gap-0.5 overflow-x-auto lg:overflow-visible"
              >
                {sections.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => jumpTo(s.id)}
                    aria-current={active === s.id ? true : undefined}
                    className={`min-h-11 px-3 rounded-[6px] flex items-center gap-2 text-left text-[14px] whitespace-nowrap lg:whitespace-normal cursor-pointer shrink-0 ${
                      active === s.id
                        ? "bg-accent-s text-accent font-semibold"
                        : "text-ink hover:bg-surface2"
                    }`}
                  >
                    <Icon n="FileText" s={16} c="text-muted shrink-0" />
                    <span>{s.title}</span>
                  </button>
                ))}
              </nav>
            </Card>
          </div>

          <Card className="min-w-0">
            {sections.map((s) => (
              <section
                key={s.id}
                id={`docs-${s.id}`}
                ref={(el) => {
                  if (el) sectionRefs.current.set(s.id, el);
                  else sectionRefs.current.delete(s.id);
                }}
                className="scroll-mt-24"
              >
                <div dangerouslySetInnerHTML={{ __html: s.html }} />
              </section>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
