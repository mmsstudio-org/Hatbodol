// HatBodol — admin audit log, wired to the real AuditLog table.
// GET /api/admin/audit is paginated (20 per page) because the log
// grows forever; an unpaged read would cross DB limits. Clean History
// (Super Admin only) deletes entries older than 7 / 15 / 30 / 60 days
// and writes one audit.clean entry, so the cleanup stays on record.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import {
  Btn,
  Chip,
  Modal,
  NativeSelect,
  Pagination,
    SkeletonTable,
} from "@/components/ui";
import { AdminTitle, Card, formatAdminDateTime } from "@/app/admin/_components/AdminUI";
import { auditActionLabel, auditDetailsSummary, auditEntityLabel } from "@/lib/audit-labels";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";

const KINDS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["area", ["এলাকা", "Areas"]],
  ["user", ["ব্যবহারকারী", "Users"]],
  ["module", ["মডিউল", "Modules"]],
  ["donation", ["অনুদান", "Donations"]],
  ["listing", ["লিস্টিং", "Listings"]],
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

export default function AdminAudit() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState("all");
  const [range, setRange] = useState("7");
  const [cleanOpen, setCleanOpen] = useState(false);
  const [cleanDays, setCleanDays] = useState("30");
  const [cleaning, setCleaning] = useState(false);
  // Set when the clean API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries the same cleanup once.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  const { data, isFetching: loading } = useQuery({
    queryKey: ["admin", "audit", kind, range, page],
    queryFn: () =>
      apiGet<{ logs: LogRow[]; total: number; totalPages: number }>(
        `/api/admin/audit?kind=${kind}&range=${range}&page=${page}&perPage=${PER_PAGE}`,
      ),
  });
  const logs = data?.logs ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const changeKind = (k: string) => {
    setKind(k);
    setPage(1);
  };

  const changeRange = (r: string) => {
    setRange(r);
    setPage(1);
  };

  const changePage = (p: number) => {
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
        toast.error(
          x("মুছা যায়নি। আবার চেষ্টা করুন।", "Could not clean. Try again."),
        );
        return;
      }
      const d = (await res.json()) as { deleted: number };
      setCleanOpen(false);
      toast.success(
        x(
          `${num(d.deleted, lang)}টি পুরনো লগ মোছা হয়েছে।`,
          `${d.deleted} old log entries removed.`,
        ),
      );
      setPage(1);
      void queryClient.invalidateQueries({ queryKey: ["admin", "audit"] });
    } catch {
      toast.error(
        x("মুছা যায়নি। আবার চেষ্টা করুন।", "Could not clean. Try again."),
      );
    } finally {
      setCleaning(false);
    }
  };

  const fmt = (iso: string) => formatAdminDateTime(iso, lang);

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
        sub={x("অ্যাডমিনের প্রতিটি পরিবর্তনের রেকর্ড", "A record of every admin change")}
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
<SkeletonTable rows={6} columns={5} label={x("অডিট লগ লোড হচ্ছে", "Loading audit log")} className="rounded-none border-0" />
        ) : logs.length === 0 ? (
          <p className="px-4 py-6 text-[14px] text-muted">
            {x("কোনো লগ পাওয়া যায়নি।", "No log entries found.")}
          </p>
        ) : (
          logs.map((l) => (
            <div
              key={l.id}
              className="px-4 py-3 border-t border-line text-[13px] grid md:grid-cols-[130px_130px_1fr_1fr_1fr] md:items-start gap-1 md:gap-2"
            >
              <span className="text-muted md:text-ink">{fmt(l.createdAt)}</span>
              <span className="font-medium break-words">{whoOf(l)}</span>
              <span className="break-words">{auditActionLabel(l.action, lang)}</span>
              <span className="text-muted md:text-ink break-words">
                {auditEntityLabel(l.entityType, lang)}
              </span>
              <span className="break-words">
                {auditDetailsSummary(l.details) || x("বিস্তারিত নেই", "No details")}
                {(l.entityId || (l.details !== null && l.details !== undefined)) && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-accent">{x("বিস্তারিত দেখুন", "View details")}</summary>
                    {l.entityId && (
                      <p className="mt-1 text-[11px] text-muted break-all">
                        {x("আইডি", "ID")}: <span className="font-mono">{l.entityId}</span>
                      </p>
                    )}
                    {l.details !== null && l.details !== undefined && (
                      <pre className="mt-1 whitespace-pre-wrap break-words rounded bg-surface2 p-2 text-[11px]">{JSON.stringify(l.details, null, 2)}</pre>
                    )}
                  </details>
                )}
              </span>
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
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setCleanOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative">
            <Modal
              onClose={() => setCleanOpen(false)}
              closeLabel={x("বন্ধ", "Close")}
              title={x("ইতিহাস মুছুন", "Clean history")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setCleanOpen(false)}>
                    {x("ক্যানসেল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    icon="Trash2"
                    st={cleaning ? "disabled" : "default"}
                    onClick={() => void doClean()}
                  >
                    {cleaning
                      ? x("মোছা হচ্ছে…", "Cleaning…")
                      : x("ডিলিট", "Delete")}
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

      
    </div>
  );
}
