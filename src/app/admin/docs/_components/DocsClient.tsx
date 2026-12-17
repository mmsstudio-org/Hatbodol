// HatBadal — API documentation viewer (fix batch 4; sticky TOC +
// hash routing 13 Dec 2026).
// Super Admin only, unless a dynamic role grants
// documentation.view; the API enforces it server-side and a plain
// Admin never sees this page. Only the API reference lives here:
// no plan or setup documents. The whole reference loads once.
// Desktop: the TOC sidebar sticks full-height beside the content
// (its own scroll when long) and never scrolls away with the
// page. Mobile: a sticky chip bar under the header. The current
// section is always in the URL hash: clicking a TOC entry pushes
// #section and smooth-scrolls, scrolling updates the hash, and
// opening a link with a hash lands on that section.

"use client";

import { smoothBehavior } from "@/lib/scroll";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Icon, SkeletonDocs } from "@/components/ui";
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
  const navRef = useRef<HTMLElement | null>(null);
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const didInitialHash = useRef(false);

  const { data, isPending: loading, isError } = useQuery({
    queryKey: ["admin", "docs", "api"],
    queryFn: () =>
      apiGet<{ title: string; sections: DocSection[] }>("/api/admin/docs"),
  });
  const sections = useMemo(() => data?.sections ?? [], [data]);

  const writeHash = useCallback((id: string, push: boolean) => {
    const hash = `#${id}`;
    if (window.location.hash === hash) return;
    if (push) window.history.pushState(null, "", hash);
    else window.history.replaceState(null, "", hash);
  }, []);

  const scrollToSection = useCallback(
    (id: string, behavior: ScrollBehavior) => {
      sectionRefs.current
        .get(id)
        ?.scrollIntoView({ behavior, block: "start" });
    },
    [],
  );

  // Opening a link with a hash lands on that section.
  useEffect(() => {
    if (sections.length === 0 || didInitialHash.current) return;
    didInitialHash.current = true;
    const id = window.location.hash.replace(/^#/, "");
    if (!id || !sections.some((s) => s.id === id)) return;
    requestAnimationFrame(() => {
      setActive(id);
      scrollToSection(id, "auto");
    });
  }, [sections, scrollToSection]);

  // Scroll-spy: highlight the section near the top and keep the
  // URL hash pointing at it.
  useEffect(() => {
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id.replace(/^docs-/, "");
            setActive(id);
            writeHash(id, false);
          }
        }
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    for (const el of sectionRefs.current.values()) observer.observe(el);
    return () => observer.disconnect();
  }, [sections, writeHash]);

  // Back/forward or a pasted hash smooth-scrolls to the section.
  // pushState/replaceState never fire hashchange, so this cannot
  // loop with the writes above.
  useEffect(() => {
    if (sections.length === 0) return;
    const onHashChange = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (!id || !sections.some((s) => s.id === id)) return;
      setActive(id);
      scrollToSection(id, smoothBehavior());
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [sections, scrollToSection]);

  // Keep the active chip visible in the mobile chip bar.
  useEffect(() => {
    if (!active) return;
    const nav = navRef.current;
    const chip = chipRefs.current.get(active);
    if (!nav || !chip || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({
      left: chip.offsetLeft - nav.clientWidth / 2 + chip.clientWidth / 2,
      behavior: smoothBehavior(),
    });
  }, [active]);

  const jumpTo = (id: string) => {
    setActive(id);
    writeHash(id, true);
    scrollToSection(id, smoothBehavior());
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
          "API রেফারেন্স: সব এন্ডপয়েন্ট ও MCP টুল",
          "API reference: every endpoint and MCP tool",
        )}
      />

      {loading ? (
<SkeletonDocs label={x("ডকুমেন্টেশন লোড হচ্ছে", "Loading documentation")} />
      ) : sections.length === 0 ? (
        <p className="text-[14px] text-muted py-6">
          {x("কোনো ডকুমেন্ট পাওয়া যায়নি।", "No documentation found.")}
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[240px_1fr] items-start">
          {/* Sticky TOC: chip bar under the header on mobile,
              full-height sidebar on desktop. It never scrolls
              away with the content; a long TOC scrolls inside
              itself. */}
          <div className="sticky top-14 lg:top-24 z-20 bg-bg">
            <Card className="p-2">
              <nav
                ref={navRef}
                aria-label={x("সূচিপত্র", "Table of contents")}
                className="flex lg:grid gap-0.5 overflow-x-auto lg:overflow-y-auto lg:max-h-[calc(100dvh-8.5rem)]"
              >
                {sections.map((s) => (
                  <button
                    key={s.id}
                    ref={(el) => {
                      if (el) chipRefs.current.set(s.id, el);
                      else chipRefs.current.delete(s.id);
                    }}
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
                className="scroll-mt-32 lg:scroll-mt-24"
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
