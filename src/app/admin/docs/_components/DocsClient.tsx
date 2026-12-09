// HatBodol — admin docs viewer. Admin / Super Admin only; the API
// enforces it server-side, and no public page links to /admin/docs.
// Lists docs/*.md and renders the selected doc (server-rendered
// safe HTML) beside the list.

"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

interface DocFile {
  slug: string;
  title: string;
}

export default function DocsClient() {
  const x = useT2();
  const [selected, setSelected] = useState<string | null>(null);

  const { data, isPending: loading, isError } = useQuery({
    queryKey: ["admin", "docs", selected ?? "first"],
    queryFn: () =>
      apiGet<{ files: DocFile[]; selected: string | null; html: string }>(
        selected
          ? `/api/admin/docs?doc=${encodeURIComponent(selected)}`
          : "/api/admin/docs",
      ),
  });
  const files = data?.files ?? [];
  const active = data?.selected ?? null;
  const html = data?.html ?? "";

  return (
    <div>
      <AdminTitle
        title={x("ডকুমেন্টেশন", "Documentation")}
        sub={x(
          "প্রকল্পের ডকুমেন্ট — শুধু প্রশাসকদের জন্য",
          "Project docs, for admins only",
        )}
      />

      {loading ? (
        <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
      ) : isError ? (
        <p className="text-[14px] text-bad py-6">
          {x("ডকুমেন্ট লোড করা যায়নি।", "Could not load the docs.")}
        </p>
      ) : files.length === 0 ? (
        <p className="text-[14px] text-muted py-6">
          {x("কোনো ডকুমেন্ট পাওয়া যায়নি।", "No docs found.")}
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr] items-start">
          <Card className="p-2 grid gap-0.5">
            {files.map((f) => (
              <button
                key={f.slug}
                type="button"
                onClick={() => setSelected(f.slug)}
                aria-current={active === f.slug ? true : undefined}
                className={`min-h-11 px-3 rounded-[6px] flex items-center gap-2 text-left text-[14px] cursor-pointer ${
                  active === f.slug
                    ? "bg-accent-s text-accent font-semibold"
                    : "text-ink hover:bg-surface2"
                }`}
              >
                <Icon n="FileText" s={16} c="text-muted shrink-0" />
                <span className="min-w-0">
                  <span className="block truncate">{f.title}</span>
                  <span className="block text-[12px] text-muted truncate">{f.slug}</span>
                </span>
              </button>
            ))}
          </Card>

          <Card>
            {active && (
              <p className="text-[12px] text-muted mb-3">
                {active}
              </p>
            )}
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </Card>
        </div>
      )}
    </div>
  );
}
