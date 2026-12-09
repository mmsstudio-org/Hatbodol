// HatBodol — admin audit log, wired to the real AuditLog table.
// GET /api/admin/audit is paginated (20 per page) because the log
// grows forever; an unpaged read would cross DB limits. Clean History
// (Super Admin only) deletes entries older than 7 / 15 / 30 / 60 days
// and writes one audit.clean entry, so the cleanup stays on record.

"use client";

import { useEffect, useState } from "react";
import { useT2, useLang } from "@/lib/i18n";
import {
  Btn,
  Chip,
  Modal,
  NativeSelect,
  Pagination,
  Toast,
} from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";

const KINDS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["area", ["এলাকা", "Areas"]],
  ["user", ["ব্যবহারকারী", "Users"]],
  ["module", ["মডিউল", "Modules"]],
  ["donation", ["অনুদান", "Donations"]],
  ["listing", ["বিজ্ঞাপন", "Listings"]],
  ["phone", ["ফোন", "Phone"]],
  ["mcp_key", ["MCP কী", "MCP keys"]],
  ["audit", ["অডিট", "Audit"]],
  ["other", ["অন্যান্য", "Other"]],
];

const PER_PAGE = 20;

interface LogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: unknown;
  createdAt: string;
  actorName: string | null;
}

function detailsText(details: unknown): string {
  if (details === null || details === undefined) return "";
  if (typeof details === "string") return details;
  try {
    const s = JSON.stringify(details);
    return s.length > 80 ? `${s.slice(0, 80)}…` : s;
  } catch {
    return "";
  }
}

export default function AdminAudit() {
  const x = useT2();
  const lang = useLang();
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState("all");
  const [range, setRange] = useState("7");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [cleanOpen, setCleanOpen] = useState(false);
  const [cleanDays, setCleanDays] = useState("30");
  const [cleaning, setCleaning] = useState(false);
  // Set when the clean API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries the same cleanup once.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Loads the current filter/page. setState only happens inside the
  // fetch callbacks, guarded by `cancelled`, and the effect returns a
  // cleanup — the subscription pattern the lint rule allows.
  // Loading is switched on by the user actions below, not here.
  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/admin/audit?kind=${kind}&range=${range}&page=${page}&perPage=${PER_PAGE}`,
    )
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { logs: LogRow[]; total: number; totalPages: number };
        setLogs(data.logs);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLogs([]);
        setTotal(0);
        setTotalPages(1);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, range, page, refreshKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const changeKind = (k: string) => {
    setLoading(true);
    setKind(k);
    setPage(1);
  };

  const changeRange = (r: string) => {
    setLoading(true);
    setRange(r);
    setPage(1);
  };

  const changePage = (p: number) => {
    setLoading(true);
    setPage(p);
  };

  const doClean = async () => {
    setCleaning(true);
    try {
      const res = await fetch(
        `/api/admin/audit?olderThanDays=${cleanDays}`,
        { method: "DELETE" },
      );
      if (await responseNeedsTotp(res)) {
        setTotpRetry(() => () => void doClean());
        return;
      }
      if (!res.ok) {
        setToast(
          x("মুছা যায়নি। আবার চেষ্টা করুন।", "Could not clean. Try again."),
        );
        return;
      }
      const d = (await res.json()) as { deleted: number };
      setCleanOpen(false);
      setToast(
        x(
          `${d.deleted}টি পুরনো লগ মোছা হয়েছে।`,
          `${d.deleted} old log entries removed.`,
        ),
      );
      setPage(1);
      setRefreshKey((k) => k + 1);
    } catch {
      setToast(
        x("মুছা যায়নি। আবার চেষ্টা করুন।", "Could not clean. Try again."),
      );
    } finally {
      setCleaning(false);
    }
  };

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  const whoOf = (l: LogRow) => {
    if (l.actorName) return l.actorName;
    const d = l.details as { mcpKey?: unknown } | null;
    if (d && typeof d === "object" && typeof d.mcpKey === "string") {
      return `MCP · ${d.mcpKey}`;
    }
    return x("সিস্টেম", "System");
  };

  return (
    <div>
      <AdminTitle
        title={x("অডিট লগ", "Audit Log")}
        sub={x("প্রশাসকের প্রতিটি পরিবর্তনের রেকর্ড", "A record of every admin change")}
        actions={
          <div className="flex gap-2 flex-wrap">
            <NativeSelect
              value={range}
              onChange={changeRange}
              ariaLabel={x("সময়সীমা", "Range")}
              className="w-44"
              options={[
                { value: "7", label: x("শেষ ৭ দিন", "Last 7 days") },
                { value: "30", label: x("শেষ ৩০ দিন", "Last 30 days") },
                { value: "90", label: x("শেষ ৯০ দিন", "Last 90 days") },
                { value: "all", label: x("সব সময়", "All time") },
              ]}
            />
            <Btn
              v="danger"
              size="sm"
              icon="Trash2"
              onClick={() => setCleanOpen(true)}
            >
              {x("ইতিহাস মুছুন", "Clean history")}
            </Btn>
          </div>
        }
      />

      <div className="flex gap-2 flex-wrap mb-4">
        {KINDS.map(([k, label]) => (
          <Chip key={k} on={kind === k} onClick={() => changeKind(k)}>
            {x(label[0], label[1])}
          </Chip>
        ))}
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="hidden md:grid grid-cols-[130px_130px_1fr_1fr_1fr] gap-2 px-4 h-10 items-center bg-surface2 text-[12px] uppercase tracking-wide text-muted font-semibold">
          <span>{x("কখন", "When")}</span>
          <span>{x("কে", "Who")}</span>
          <span>{x("কার্যক্রম", "Action")}</span>
          <span>{x("লক্ষ্য", "Target")}</span>
          <span>{x("পরিবর্তন", "Change")}</span>
        </div>
        {loading ? (
          <p className="px-4 py-6 text-[14px] text-muted">
            {x("লোড হচ্ছে…", "Loading…")}
          </p>
        ) : logs.length === 0 ? (
          <p className="px-4 py-6 text-[14px] text-muted">
            {x("কোনো লগ পাওয়া যায়নি।", "No log entries found.")}
          </p>
        ) : (
          logs.map((l) => (
            <div
              key={l.id}
              className="px-4 py-3 md:h-12 md:py-0 border-t border-line text-[13px] grid md:grid-cols-[130px_130px_1fr_1fr_1fr] md:items-center gap-1 md:gap-2"
            >
              <span className="text-muted md:text-ink">{fmt(l.createdAt)}</span>
              <span className="font-medium truncate">{whoOf(l)}</span>
              <span className="truncate">{l.action}</span>
              <span className="text-muted md:text-ink truncate">
                {l.entityType}
                {l.entityId ? ` · ${l.entityId.slice(0, 8)}` : ""}
              </span>
              <span className="truncate">{detailsText(l.details)}</span>
            </div>
          ))
        )}
      </Card>

      <div className="mt-4">
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          perPage={PER_PAGE}
          onChange={changePage}
        />
      </div>

      <p className="text-[12px] text-muted mt-3">
        {x(
          "লগ শুধু পড়া যায়, পরিবর্তন করা যায় না। ইতিহাস মোছা শুধু Super Admin করতে পারেন, আর মোছার রেকর্ডটাও লগে থাকে।",
          "The audit log is read-only. Only a Super Admin can clean history, and the cleanup itself stays logged.",
        )}
      </p>

      {cleanOpen && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setCleanOpen(false)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative">
            <Modal
              title={x("ইতিহাস মুছুন", "Clean history")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setCleanOpen(false)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    icon="Trash2"
                    st={cleaning ? "disabled" : "default"}
                    onClick={() => void doClean()}
                  >
                    {cleaning
                      ? x("মোছা হচ্ছে…", "Cleaning…")
                      : x("মুছুন", "Delete")}
                  </Btn>
                </>
              }
            >
              <p className="text-[14px] leading-relaxed">
                {x(
                  "এত দিনের পুরনো লগ মুছে ফেলবেন? মোছা লগ আর ফেরত আসবে না।",
                  "Delete log entries older than this? Deleted logs cannot be restored.",
                )}
              </p>
              <NativeSelect
                value={cleanDays}
                onChange={setCleanDays}
                ariaLabel={x("কত দিনের পুরনো", "How old")}
                options={[
                  { value: "7", label: x("৭ দিনের পুরনো", "Older than 7 days") },
                  { value: "15", label: x("১৫ দিনের পুরনো", "Older than 15 days") },
                  { value: "30", label: x("৩০ দিনের পুরনো", "Older than 30 days") },
                  { value: "60", label: x("৬০ দিনের পুরনো", "Older than 60 days") },
                ]}
              />
            </Modal>
          </div>
        </div>
      )}

      {totpRetry && (
        <TotpConfirmModal
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <Toast>{toast}</Toast>
        </div>
      )}
    </div>
  );
}
