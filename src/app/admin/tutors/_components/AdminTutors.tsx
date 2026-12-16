// Admin tutors: pending verification queue (view document,
// approve/reject with reason), all tutors search/filter,
// suspend/reactivate/remove, guardian review queue, tutor
// reports, fee packages CRUD, grant free access (package or
// custom valid-until date, expiry shown).
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { num, useLang, useT2 } from "@/lib/i18n";
import { apiGet, apiSend } from "@/lib/api";
import {
  canApproveTutorVerification,
  parseAdminTutorTab,
  type AdminTutorTab,
  type TutorFeePackage,
} from "@/lib/tutors-shared";
import {
  Avatar,
  Btn,
  Chip,
  Empty,
  Field,
  Modal,
  Money,
  NativeSelect,
  Pagination,
  SkeletonList,
  Switch,
} from "@/components/ui";
import {
  SalaryLine,
  SubjectChips,
  TutorStatusBadge,
  type GuardianCardData,
  type TutorCardData,
} from "@/components/tutors/tutor-ui";

interface AdminTutor extends TutorCardData {
  email: string | null;
  daysLeft: number | null;
  reportCount: number;
  hasDocument: boolean;
  documentCount: number;
  verificationSubmittedAt: string | null;
  suspendedReason: string | null;
  rejectReason: string | null;
}
interface AdminGuardian extends GuardianCardData {
  guardianEmail: string | null;
}
interface AdminReport {
  id: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
  reporterName: string;
  tutorProfileId: string;
  tutorStatus: string;
  tutorReportCount: number;
  tutorName: string;
  tutorPhone: string | null;
}

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <input
      className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";

type Tab = AdminTutorTab;

/** Fixed overlay for the shared Modal, same pattern as the other
 *  admin pages. Without it the modal card renders inline at the
 *  bottom of the page while the body scroll lock is on, so the
 *  page cannot scroll to it and the document view looks stuck. */
function ModalOverlay({
  onClose,
  closeLabel,
  width = "w-full",
  children,
}: {
  onClose: () => void;
  closeLabel: string;
  width?: string;
  children: ReactNode;
}) {
  return (
    <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onClose}
        className="absolute inset-0 bg-black/50"
      />
      <div className={`relative ${width}`}>{children}</div>
    </div>
  );
}

export default function AdminTutors() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>(() =>
    typeof window === "undefined"
      ? "pending"
      : parseAdminTutorTab(
          new URLSearchParams(window.location.search).get("tab"),
        ),
  );
  const [grantAnyOpen, setGrantAnyOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkDays, setBulkDays] = useState("30");
  const [packageForm, setPackageForm] = useState<{
    editing: TutorFeePackage | null;
  } | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [reasonFor, setReasonFor] = useState<{
    kind: "verify_reject" | "suspend" | "guardian_reject" | "remove";
    id: string;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [docUrl, setDocUrl] = useState<string | null>(null);
  const [docIsDrive, setDocIsDrive] = useState(false);
  const [grantFor, setGrantFor] = useState<AdminTutor | null>(null);
  const [grantPackage, setGrantPackage] = useState("");
  const [grantUntil, setGrantUntil] = useState("");

  // Tab lives in ?tab= so deep links open the right tab and
  // browser back/forward moves between tabs. Invalid values
  // fall back to pending and the URL is normalised to match.
  const selectTab = (next: Tab) => {
    setTab(next);
    setPage(1);
    setStatus("");
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.pushState(null, "", url.toString());
  };
  useEffect(() => {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get("tab");
    if (raw !== parseAdminTutorTab(raw)) {
      url.searchParams.set("tab", parseAdminTutorTab(raw));
      window.history.replaceState(null, "", url.toString());
    }
    const onPopState = () => {
      setTab(
        parseAdminTutorTab(
          new URLSearchParams(window.location.search).get("tab"),
        ),
      );
      setPage(1);
      setStatus("");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const params = new URLSearchParams({ tab, page: String(page) });
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["admin-tutors", params.toString()],
    queryFn: () =>
      apiGet<{
        items: unknown[];
        total: number;
        totalPages: number;
        counts: { pending: number; guardian: number; reports: number };
      }>(`/api/admin/tutors?${params.toString()}`),
  });
  const { data: packagesData } = useQuery({
    queryKey: ["admin-tutor-packages"],
    queryFn: () =>
      apiGet<{ items: TutorFeePackage[] }>("/api/admin/tutors/packages"),
  });
  const packages = packagesData?.items ?? [];

  useEffect(() => {
    return () => {
      if (docUrl) URL.revokeObjectURL(docUrl);
    };
  }, [docUrl]);

  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: ["admin-tutors"] });

  const tutorAction = useMutation({
    mutationFn: (input: { id: string; action: string; reason?: string }) =>
      apiSend(`/api/admin/tutors/${input.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: input.action, reason: input.reason }),
      }),
    onSuccess: () => {
      toast.success(x("সেভ হয়েছে", "Saved"));
      setReasonFor(null);
      setReason("");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const guardianAction = useMutation({
    mutationFn: (input: { id: string; action: string; reason?: string }) =>
      apiSend(`/api/admin/tutors/guardian/${input.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: input.action, reason: input.reason }),
      }),
    onSuccess: () => {
      toast.success(x("সেভ হয়েছে", "Saved"));
      setReasonFor(null);
      setReason("");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const reportAction = useMutation({
    mutationFn: (input: { id: string; action: string }) =>
      apiSend(`/api/admin/tutors/reports/${input.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: input.action }),
      }),
    onSuccess: () => {
      toast.success(x("সেভ হয়েছে", "Saved"));
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const grant = useMutation({
    mutationFn: () =>
      apiSend(`/api/admin/tutors/${grantFor?.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grant_free",
          packageId: grantPackage || undefined,
          validUntil: grantUntil || undefined,
        }),
      }),
    onSuccess: (res: unknown) => {
      const expiresAt = (res as { expiresAt?: string })?.expiresAt;
      toast.success(
        x(
          `ফ্রি অ্যাক্সেস দেওয়া হয়েছে${expiresAt ? `, মেয়াদ ${new Date(expiresAt).toLocaleDateString("bn-BD")}` : ""}`,
          `Free access granted${expiresAt ? `, valid until ${new Date(expiresAt).toLocaleDateString("en-GB")}` : ""}`,
        ),
      );
      setGrantFor(null);
      setGrantPackage("");
      setGrantUntil("");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: bulkCount } = useQuery({
    queryKey: ["admin-tutors-bulk-eligible"],
    queryFn: () => apiGet<{ eligible: number }>("/api/admin/tutors/grant-all"),
    enabled: bulkOpen,
  });
  const bulkGrant = useMutation({
    mutationFn: () =>
      apiSend("/api/admin/tutors/grant-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: Number(bulkDays) }),
      }),
    onSuccess: (res: unknown) => {
      const granted = (res as { granted?: number })?.granted ?? 0;
      toast.success(
        x(
          `${n(granted)} জন টিউটর ${n(Number(bulkDays))} দিন ফ্রি পেয়েছেন`,
          `${granted} tutor(s) received ${bulkDays} free days`,
        ),
      );
      setBulkOpen(false);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const viewDocument = async (id: string, slot: number) => {
    try {
      const res = await fetch(`/api/admin/tutors/${id}/document?slot=${slot}`);
      if (!res.ok) throw new Error("Document could not be loaded");
      const type = res.headers.get("content-type") ?? "";
      if (type.includes("application/json")) {
        const d = (await res.json()) as { kind?: string; url?: string };
        if (!d.url) throw new Error("Document could not be loaded");
        setDocIsDrive(true);
        setDocUrl(d.url);
      } else {
        const blob = await res.blob();
        setDocIsDrive(false);
        setDocUrl(URL.createObjectURL(blob));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    }
  };

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "pending", label: x("যাচাই বাকি", "Pending verification"), count: data?.counts.pending },
    { key: "all", label: x("সব টিউটর", "All tutors") },
    { key: "guardian", label: x("অভিভাবক পোস্ট", "Guardian posts"), count: data?.counts.guardian },
    { key: "reports", label: x("রিপোর্ট", "Reports"), count: data?.counts.reports },
    { key: "packages", label: x("ফি প্যাকেজ", "Fee packages") },
  ];

  const submitReason = () => {
    if (!reasonFor) return;
    if (reasonFor.kind === "guardian_reject")
      guardianAction.mutate({ id: reasonFor.id, action: "reject", reason });
    else if (reasonFor.kind === "remove")
      tutorAction.mutate({ id: reasonFor.id, action: "remove", reason });
    else
      tutorAction.mutate({ id: reasonFor.id, action: reasonFor.kind, reason });
  };

  return (
    <div className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="font-serif font-bold text-[26px]">
          {x("টিউটর", "Tutors")}
        </h1>
        <p className="text-muted text-[14px]">
          {x(
            "যাচাই নথি শুধু অ্যাডমিন দেখতে পারে, সিদ্ধান্তের পর নথি মুছে যায়।",
            "Verification documents are admin-only and deleted after the decision.",
          )}
        </p>
      </header>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Chip
            key={t.key}
            on={tab === t.key}
            onClick={() => selectTab(t.key)}
          >
            {t.label}
            {typeof t.count === "number" && t.count > 0
              ? ` (${n(t.count)})`
              : ""}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="flex-1 min-w-[200px]">
          <SearchInput
            value={q}
            onChange={(v) => {
              setQ(v);
              setPage(1);
            }}
            placeholder={
              tab === "packages"
                ? x("প্যাকেজের নাম খুঁজুন", "Search package name")
                : x("নাম, ইমেইল বা ফোন খুঁজুন", "Search name, email or phone")
            }
          />
        </span>
        {(tab === "all" || tab === "guardian" || tab === "reports") && (
          <NativeSelect
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            placeholder={x("সব স্ট্যাটাস", "All statuses")}
            options={[
              tab === "guardian"
                ? { value: "", label: x("রিভিউ বাকি (ডিফল্ট)", "In review (default)") }
                : tab === "reports"
                  ? { value: "", label: x("খোলা (ডিফল্ট)", "Open (default)") }
                  : { value: "", label: x("সব স্ট্যাটাস", "All statuses") },
              ...(tab === "guardian" || tab === "reports"
                ? [{ value: "ALL", label: x("সব স্ট্যাটাস", "All statuses") }]
                : []),
              ...(tab === "all"
                ? [
                    { value: "PENDING", label: x("অপেক্ষমাণ", "Pending") },
                    { value: "ACTIVE", label: x("চালু", "Active") },
                    { value: "EXPIRED", label: x("মেয়াদ শেষ", "Expired") },
                    { value: "REJECTED", label: x("প্রত্যাখ্যাত", "Rejected") },
                    { value: "SUSPENDED", label: x("বন্ধ", "Suspended") },
                  ]
                : tab === "guardian"
                  ? [
                      { value: "REVIEW", label: x("রিভিউ বাকি", "In review") },
                      { value: "APPROVED", label: x("অনুমোদিত", "Approved") },
                      { value: "REJECTED", label: x("প্রত্যাখ্যাত", "Rejected") },
                      { value: "CLOSED", label: x("বন্ধ", "Closed") },
                    ]
                  : [
                      { value: "OPEN", label: x("খোলা", "Open") },
                      { value: "ACTION_TAKEN", label: x("ব্যবস্থা নেওয়া হয়েছে", "Action taken") },
                      { value: "DISMISSED", label: x("খারিজ", "Dismissed") },
                      { value: "ESCALATED", label: x("উপরে পাঠানো", "Escalated") },
                    ]),
            ]}
          />
        )}
        {tab === "packages" && (
          <Btn icon="Plus" onClick={() => setPackageForm({ editing: null })}>
            {x("নতুন প্যাকেজ", "New package")}
          </Btn>
        )}
        {(tab === "packages" || tab === "all") && (
          <Btn v="secondary" icon="Gift" onClick={() => setGrantAnyOpen(true)}>
            {x("ফ্রি অ্যাক্সেস দিন", "Grant free access")}
          </Btn>
        )}
        {(tab === "packages" || tab === "all") && (
          <Btn v="secondary" icon="Users" onClick={() => setBulkOpen(true)}>
            {x("সবাইকে ফ্রি দিন", "Grant all free")}
          </Btn>
        )}
      </div>

      {tab === "packages" ? (
        <PackagesEditor
          packages={packages}
          search={q}
          form={packageForm}
          onCloseForm={() => setPackageForm(null)}
          onEdit={(pkg) => setPackageForm({ editing: pkg })}
        />
      ) : isPending ? (
        <SkeletonList rows={6} label={x("লোড হচ্ছে", "Loading")} />
      ) : isError || !data ? (
        <Empty
          icon="TriangleAlert"
          title={x("লোড হয়নি", "Did not load")}
          text={x("আবার চেষ্টা করুন।", "Please try again.")}
          action={<Btn size="sm" v="secondary" onClick={() => void refetch()}>{x("আবার চেষ্টা", "Retry")}</Btn>}
        />
      ) : data.items.length === 0 ? (
        <Empty
          icon="GraduationCap"
          title={x("কিছু নেই", "Nothing here")}
          text={x("এই তালিকায় এখন কিছু নেই।", "This list is empty right now.")}
        />
      ) : (
        <>
          <div className="grid gap-3">
            {(tab === "pending" || tab === "all") &&
              (data.items as AdminTutor[]).map((t) => (
                <article key={t.id} className="bg-surface border border-line rounded-lg p-4 grid gap-3 min-w-0">
                  {/* Top layer: photo + name + verified/status only.
                      Everything else runs full width below, so no
                      narrow column beside the photo on mobile. */}
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar n={t.name} s={52} img={t.image} />
                    <div className="flex-1 min-w-0 grid gap-0.5">
                    <p className="font-bold flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="min-w-0 break-words">{t.name}</span>
                      <TutorStatusBadge status={t.status} />
                      {!t.isPublic && (
                        <span className="text-[13px] text-muted">
                          {x("লুকানো (টিউটর নিজে বন্ধ রেখেছেন)", "Hidden by tutor")}
                        </span>
                      )}
                    </p>
                    {t.verified && (
                      <span className="inline-flex items-center gap-1 text-accent text-[13px] font-semibold">
                        {x("যাচাইকৃত", "Verified")}
                      </span>
                    )}
                    </div>
                  </div>
                  <div className="grid gap-1.5 min-w-0">
                      <p className="text-[13px] text-muted break-words">
                        {[t.university, t.department].filter(Boolean).join(" · ")}
                        {t.email ? ` · ${t.email}` : ""}
                        {t.contactPhone ? ` · ${t.contactPhone}` : ""}
                      </p>
                      <p className="text-[13px] text-muted break-words">
                        {x("মেয়াদ: ", "Expiry: ")}
                        {t.expiresAt
                          ? new Date(t.expiresAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB")
                          : x("নেই", "none")}
                        {t.daysLeft !== null
                          ? x(` (${n(t.daysLeft)} দিন বাকি)`, ` (${t.daysLeft} day(s) left)`)
                          : ""}
                        {" · "}
                        {x(`রিপোর্ট ${n(t.reportCount)}`, `${t.reportCount} report(s)`)}
                        {" · "}
                        <SalaryLine min={t.salaryMin} max={t.salaryMax} />
                      </p>
                      {t.note && <p className="text-[14px] break-words">{t.note}</p>}
                      <SubjectChips subjects={t.subjects} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {t.hasDocument &&
                      Array.from(
                        { length: Math.max(1, t.documentCount || 1) },
                        (_, i) => i + 1,
                      ).map((slot) => (
                        <Btn
                          key={slot}
                          size="sm"
                          v="secondary"
                          icon="Eye"
                          onClick={() => void viewDocument(t.id, slot)}
                        >
                          {x(`নথি ${n(slot)} দেখুন`, `View document ${slot}`)}
                        </Btn>
                      ))}
                    {canApproveTutorVerification({
                      tab,
                      verified: t.verified,
                      hasDocument: t.hasDocument,
                    }) && (
                      <>
                        <Btn size="sm" onClick={() => tutorAction.mutate({ id: t.id, action: "verify_approve" })}>
                          {x("যাচাই অনুমোদন", "Approve verification")}
                        </Btn>
                        <Btn size="sm" v="secondary" onClick={() => setReasonFor({ kind: "verify_reject", id: t.id })}>
                          {x("প্রত্যাখ্যান", "Reject")}
                        </Btn>
                      </>
                    )}
                    <Btn size="sm" v="secondary" onClick={() => setGrantFor(t)}>
                      {x("ফ্রি অ্যাক্সেস দিন", "Grant free access")}
                    </Btn>
                    {t.status !== "SUSPENDED" ? (
                      <Btn size="sm" v="ghost" onClick={() => setReasonFor({ kind: "suspend", id: t.id })}>
                        {x("বন্ধ করুন", "Suspend")}
                      </Btn>
                    ) : (
                      <Btn size="sm" v="secondary" onClick={() => tutorAction.mutate({ id: t.id, action: "reactivate" })}>
                        {x("আবার চালু", "Reactivate")}
                      </Btn>
                    )}
                    <Btn size="sm" v="ghost" onClick={() => setReasonFor({ kind: "remove", id: t.id })}>
                      {x("সরিয়ে ফেলুন", "Remove")}
                    </Btn>
                  </div>
                </article>
              ))}
            {tab === "guardian" &&
              (data.items as AdminGuardian[]).map((g) => (
                <article key={g.id} className="bg-surface border border-line rounded-lg p-4 grid gap-3 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar n={g.guardianName} s={48} img={g.guardianImage} />
                    <p className="flex-1 min-w-0 font-bold flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="min-w-0 break-words">{g.guardianName}</span>
                      <TutorStatusBadge status={g.status} />
                    </p>
                  </div>
                  <div className="grid gap-1.5 min-w-0">
                      <p className="text-[13px] text-muted break-words">
                        {g.guardianEmail ?? ""}
                        {g.guardianPhone ? ` · ${g.guardianPhone}` : ""}
                        {" · "}
                        {x(`সপ্তাহে ${n(g.daysPerWeek)} দিন`, `${g.daysPerWeek} day(s)/week`)}
                        {" · "}
                        <SalaryLine min={g.salaryMin} max={g.salaryMax} />
                      </p>
                      {g.note && <p className="text-[14px] break-words">{g.note}</p>}
                      <SubjectChips subjects={g.subjects} />
                  </div>
                  {g.status === "REVIEW" && (
                    <div className="flex flex-wrap gap-2">
                      <Btn size="sm" onClick={() => guardianAction.mutate({ id: g.id, action: "approve" })}>
                        {x("অনুমোদন", "Approve")}
                      </Btn>
                      <Btn size="sm" v="secondary" onClick={() => setReasonFor({ kind: "guardian_reject", id: g.id })}>
                        {x("প্রত্যাখ্যান", "Reject")}
                      </Btn>
                    </div>
                  )}
                </article>
              ))}
            {tab === "reports" &&
              (data.items as AdminReport[]).map((r) => (
                <article key={r.id} className="bg-surface border border-line rounded-lg p-4 grid gap-2">
                  <p className="font-bold flex flex-wrap items-center gap-2">
                    {r.tutorName}
                    <TutorStatusBadge status={r.tutorStatus} />
                    <span className="text-[13px] text-muted font-normal">
                      {r.reason} · {x(`মোট রিপোর্ট ${n(r.tutorReportCount)}`, `${r.tutorReportCount} total report(s)`)}
                    </span>
                  </p>
                  <p className="text-[14px]">{r.details || x("বিস্তারিত নেই", "No details")}</p>
                  <p className="text-[13px] text-muted">
                    {x("রিপোর্টকারী: ", "Reporter: ")}
                    {r.reporterName}
                    {r.tutorPhone ? ` · ${r.tutorPhone}` : ""}
                  </p>
                  {r.status === "OPEN" && (
                    <div className="flex flex-wrap gap-2">
                      <Btn size="sm" onClick={() => reportAction.mutate({ id: r.id, action: "resolve" })}>
                        {x("সমাধান হয়েছে", "Resolve")}
                      </Btn>
                      <Btn size="sm" v="secondary" onClick={() => reportAction.mutate({ id: r.id, action: "dismiss" })}>
                        {x("খারিজ", "Dismiss")}
                      </Btn>
                      <Btn size="sm" v="ghost" onClick={() => reportAction.mutate({ id: r.id, action: "suspend" })}>
                        {x("টিউটর বন্ধ করুন", "Suspend tutor")}
                      </Btn>
                    </div>
                  )}
                </article>
              ))}
          </div>
          <Pagination page={page} totalPages={data.totalPages} total={data.total} perPage={20} onChange={setPage} />
        </>
      )}


      {bulkOpen && (
        <ModalOverlay
          onClose={() => setBulkOpen(false)}
          closeLabel={x("বন্ধ", "Close")}
          width="w-full sm:w-2/3 lg:w-1/2"
        >
          <Modal
            onClose={() => setBulkOpen(false)}
            closeLabel={x("বন্ধ", "Close")}
            title={x("সব টিউটরকে ফ্রি অ্যাক্সেস", "Free access for all tutors")}
            w="w-full"
            foot={
              <>
                <Btn v="secondary" onClick={() => setBulkOpen(false)}>
                  {x("ক্যানসেল", "Cancel")}
                </Btn>
                <Btn
                  st={
                    bulkGrant.isPending ||
                    !Number.isInteger(Number(bulkDays)) ||
                    Number(bulkDays) < 1 ||
                    Number(bulkDays) > 365 ||
                    (bulkCount?.eligible ?? 0) === 0
                      ? "disabled"
                      : "default"
                  }
                  onClick={() => bulkGrant.mutate()}
                >
                  {bulkGrant.isPending
                    ? x("দেওয়া হচ্ছে…", "Granting…")
                    : x("নিশ্চিত করে দিন", "Confirm grant")}
                </Btn>
              </>
            }
          >
            <div className="grid gap-4">
              <Field
                label={x("কত দিন ফ্রি দেবেন?", "How many free days?")}
                hint={x(
                  "১ থেকে ৩৬৫ দিন। চলমান মেয়াদের সাথে যোগ হবে, মেয়াদ শেষ হলে আজ থেকে শুরু হবে।",
                  "1 to 365 days. Added to a running expiry, or starts today if already expired.",
                )}
              >
                <span className="flex flex-wrap items-center gap-2">
                  <input
                    className={inputCls + " w-32"}
                    type="number"
                    min={1}
                    max={365}
                    value={bulkDays}
                    onChange={(e) => setBulkDays(e.target.value)}
                    aria-label={x("দিন", "Days")}
                  />
                  {[30, 90, 180].map((d) => (
                    <Chip
                      key={d}
                      on={Number(bulkDays) === d}
                      onClick={() => setBulkDays(String(d))}
                    >
                      {x(`${n(d)} দিন`, `${d} days`)}
                    </Chip>
                  ))}
                </span>
              </Field>
              <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2.5 text-[14px] leading-relaxed text-warn">
                {x(
                  `সতর্কতা: প্রত্যেক যাচাইকৃত চালু বা মেয়াদ-শেষ টিউটর (এখন ${n(bulkCount?.eligible ?? 0)} জন) ${n(Number(bulkDays) || 0)} দিন করে ফ্রি পাবেন এবং notification যাবে। বন্ধ, প্রত্যাখ্যাত আর যাচাই বাকি প্রোফাইল বাদ থাকবে। এটা ফেরত নেওয়া যাবে না। টিউটরের নিজের একবারের ফ্রি প্যাকেজের সুযোগ আগের মতোই থাকবে।`,
                  `Warning: every verified active or expired tutor (${bulkCount?.eligible ?? 0} right now) will get ${Number(bulkDays) || 0} free days and a notification. Suspended, rejected and unverified profiles are excluded. This cannot be undone. Each tutor keeps their own one-time free package.`,
                )}
              </p>
            </div>
          </Modal>
        </ModalOverlay>
      )}
      {grantAnyOpen && (
        <ModalOverlay
          onClose={() => setGrantAnyOpen(false)}
          closeLabel={x("বন্ধ", "Close")}
          width="w-full sm:w-2/3 lg:w-1/2"
        >
          <Modal
            onClose={() => setGrantAnyOpen(false)}
            closeLabel={x("বন্ধ", "Close")}
            title={x("যেকোনো ব্যবহারকারীকে ফ্রি অ্যাক্সেস", "Grant free access to any user")}
            w="w-full"
          >
            <GrantByUser
              packages={packages}
              onDone={() => setGrantAnyOpen(false)}
            />
          </Modal>
        </ModalOverlay>
      )}
      {reasonFor && (
        <ModalOverlay onClose={() => setReasonFor(null)} closeLabel={x("বন্ধ", "Close")}>
        <Modal
          onClose={() => setReasonFor(null)}
          closeLabel={x("বন্ধ", "Close")}
          foot={
            <>
              <Btn v="secondary" onClick={() => setReasonFor(null)}>
                {x("ক্যানসেল", "Cancel")}
              </Btn>
              <Btn onClick={submitReason}>{x("নিশ্চিত করুন", "Confirm")}</Btn>
            </>
          }
          title={
            reasonFor.kind === "remove"
              ? x("টিউটর প্রোফাইল সরাবেন?", "Remove tutor profile?")
              : x("কারণ লিখুন", "Write the reason")
          }
        >
          <div className="grid gap-3">
            {reasonFor.kind === "remove" && (
              <p className="text-[14px] text-muted">
                {x(
                  "প্রোফাইল মুছে যাবে। পেমেন্ট রেকর্ড থাকবে।",
                  "The profile is deleted. Payment records stay.",
                )}
              </p>
            )}
            <Field label={x("কারণ", "Reason")}>
              <textarea
                className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
          </div>
        </Modal>
        </ModalOverlay>
      )}
      {docUrl && (
        <ModalOverlay
          onClose={() => setDocUrl(null)}
          closeLabel={x("বন্ধ", "Close")}
          width="w-full sm:w-2/3 lg:w-1/2"
        >
        <Modal
          onClose={() => setDocUrl(null)}
          closeLabel={x("বন্ধ", "Close")}
          title={x("যাচাই নথি", "Verification document")}
          w="w-full"
          foot={
            <Btn v="secondary" onClick={() => setDocUrl(null)}>
              {x("বন্ধ", "Close")}
            </Btn>
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={docUrl}
            alt={x("যাচাই নথি", "Verification document")}
            className="w-full h-auto max-h-[calc(100dvh-14rem)] object-contain rounded-lg"
          />
          <p className="text-[13px] text-muted mt-2">
            {docIsDrive
              ? x(
                  "এটি টিউটরের দেওয়া public Drive লিংকের ছবি। সিদ্ধান্তের পর লিংকটি আমাদের কাছ থেকে মুছে যাবে।",
                  "This image comes from the tutor public Drive link. The link is deleted from our side after the decision.",
                )
              : x(
                  "সিদ্ধান্তের পর এই নথি মুছে যাবে।",
                  "This document is deleted after the decision.",
                )}
          </p>
        </Modal>
        </ModalOverlay>
      )}
      {grantFor && (
        <ModalOverlay onClose={() => setGrantFor(null)} closeLabel={x("বন্ধ", "Close")}>
        <Modal
          onClose={() => setGrantFor(null)}
          closeLabel={x("বন্ধ", "Close")}
          title={x(`ফ্রি অ্যাক্সেস: ${grantFor.name}`, `Free access: ${grantFor.name}`)}
        >
          <div className="grid gap-3">
            <p className="text-[14px] text-muted">
              {x("বর্তমান মেয়াদ: ", "Current expiry: ")}
              {grantFor.expiresAt
                ? new Date(grantFor.expiresAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB")
                : x("নেই", "none")}
            </p>
            <Field label={x("প্যাকেজ বেছে নিন", "Choose a package")}>
              <NativeSelect
                value={grantPackage}
                onChange={(v) => {
                  setGrantPackage(v);
                  if (v) setGrantUntil("");
                }}
                placeholder={x("প্যাকেজ নয়", "No package")}
                options={[
                  { value: "", label: x("প্যাকেজ নয়", "No package") },
                  ...packages.map((p) => ({
                    value: p.id ?? "",
                    label: `${lang === "bn" ? p.nameBn : p.nameEn} (${n(p.days)} ${x("দিন", "days")})`,
                  })),
                ]}
              />
            </Field>
            <Field label={x("অথবা কাস্টম মেয়াদ শেষের তারিখ", "Or a custom valid-until date")}>
              <input
                type="date"
                className={inputCls}
                value={grantUntil}
                onChange={(e) => {
                  setGrantUntil(e.target.value);
                  if (e.target.value) setGrantPackage("");
                }}
              />
            </Field>
            <span className="flex gap-2">
              <Btn
                st={grant.isPending || (!grantPackage && !grantUntil) ? "disabled" : "default"}
                onClick={() => grant.mutate()}
              >
                {x("ফ্রি অ্যাক্সেস দিন", "Grant free access")}
              </Btn>
              <Btn v="secondary" onClick={() => setGrantFor(null)}>
                {x("ক্যানসেল", "Cancel")}
              </Btn>
            </span>
          </div>
        </Modal>
        </ModalOverlay>
      )}
    </div>
  );
}

function GrantByUser({
  packages,
  onDone,
}: {
  packages: TutorFeePackage[];
  onDone: () => void;
}) {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  const [q, setQ] = useState("");
  const [userId, setUserId] = useState("");
  const [packageId, setPackageId] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const { data } = useQuery({
    queryKey: ["grant-user-search", q],
    queryFn: () =>
      apiGet<{ items: { id: string; name: string; email: string }[] }>(
        `/api/admin/users?q=${encodeURIComponent(q)}&page=1&perPage=8`,
      ),
    enabled: q.trim().length >= 2,
    retry: false,
  });
  const grant = useMutation({
    mutationFn: () =>
      apiSend("/api/admin/tutors/grant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          packageId: packageId || undefined,
          validUntil: validUntil || undefined,
        }),
      }),
    onSuccess: (res: unknown) => {
      const r = res as { expiresAt?: string; appliedNow?: boolean };
      toast.success(
        x(
          r.appliedNow
            ? `ফ্রি অ্যাক্সেস চালু হয়েছে, মেয়াদ ${r.expiresAt ? new Date(r.expiresAt).toLocaleDateString("bn-BD") : ""}`
            : "ফ্রি অ্যাক্সেস সেভ হয়েছে, টিউটর প্রোফাইল বানালেই চালু হবে",
          r.appliedNow
            ? `Free access is live, valid until ${r.expiresAt ? new Date(r.expiresAt).toLocaleDateString("en-GB") : ""}`
            : "Free access saved; it activates when the tutor profile is created",
        ),
      );
      setUserId("");
      setPackageId("");
      setValidUntil("");
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="grid gap-3">
      <p className="text-[13px] text-muted">
        {x(
          "প্রোফাইল না থাকলেও দেওয়া যায়; প্রোফাইল বানালেই চালু হবে।",
          "Works before a profile exists; it activates on profile creation.",
        )}
      </p>
      <SearchInput
        value={q}
        onChange={setQ}
        placeholder={x("নাম, ইমেইল বা ফোন দিয়ে খুঁজুন", "Search by name, email or phone")}
      />
      {(data?.items ?? []).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data?.items.map((u) => (
            <Chip key={u.id} on={userId === u.id} onClick={() => setUserId(u.id)}>
              {u.name} · {u.email}
            </Chip>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={x("প্যাকেজ", "Package")}>
          <NativeSelect
            value={packageId}
            onChange={(v) => {
              setPackageId(v);
              if (v) setValidUntil("");
            }}
            placeholder={x("প্যাকেজ নয়", "No package")}
            options={[
              { value: "", label: x("প্যাকেজ নয়", "No package") },
              ...packages.map((p) => ({
                value: p.id ?? "",
                label: `${lang === "bn" ? p.nameBn : p.nameEn} (${n(p.days)} ${x("দিন", "days")})`,
              })),
            ]}
          />
        </Field>
        <Field label={x("অথবা মেয়াদ শেষের তারিখ", "Or valid-until date")}>
          <input
            type="date"
            className={inputCls}
            value={validUntil}
            onChange={(e) => {
              setValidUntil(e.target.value);
              if (e.target.value) setPackageId("");
            }}
          />
        </Field>
      </div>
      <span>
        <Btn
          st={!userId || (!packageId && !validUntil) || grant.isPending ? "disabled" : "default"}
          onClick={() => grant.mutate()}
        >
          {x("ফ্রি অ্যাক্সেস দিন", "Grant free access")}
        </Btn>
      </span>
    </div>
  );
}

export function PackagesEditor({
  packages,
  search,
  form,
  onCloseForm,
  onEdit,
}: {
  packages: TutorFeePackage[];
  // Controlled from /admin/tutors (top bar owns search + New
  // package). Site Settings reuses this editor uncontrolled and
  // gets its own New package button below.
  search?: string;
  form?: { editing: TutorFeePackage | null } | null;
  onCloseForm?: () => void;
  onEdit?: (pkg: TutorFeePackage) => void;
}) {
  const [ownForm, setOwnForm] = useState<{
    editing: TutorFeePackage | null;
  } | null>(null);
  const controlled = form !== undefined;
  const activeForm = controlled ? form : ownForm;
  const closeForm = onCloseForm ?? (() => setOwnForm(null));
  const editPackage = onEdit ?? ((pkg: TutorFeePackage) => setOwnForm({ editing: pkg }));
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-tutor-packages"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-tutors"] });
  };
  const remove = useMutation({
    mutationFn: (id: string) =>
      apiSend(`/api/admin/tutors/packages/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success(x("প্যাকেজ মুছে গেছে", "Package deleted"));
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const toggle = useMutation({
    mutationFn: (pkg: TutorFeePackage) =>
      apiSend(`/api/admin/tutors/packages/${pkg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !pkg.isActive }),
      }),
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const needle = (search ?? "").trim().toLowerCase();
  const visible = needle
    ? packages.filter(
        (pkg) =>
          (pkg.nameBn ?? "").toLowerCase().includes(needle) ||
          (pkg.nameEn ?? "").toLowerCase().includes(needle),
      )
    : packages;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[14px] text-muted flex-1 min-w-[200px]">
          {x(
            "দাম ০ হলে ফ্রি প্রোমো প্যাকেজ। টিউটর একবার নিতে পারবে।",
            "Price 0 makes a free promo package, claimable once per tutor.",
          )}
        </p>
        {!controlled && (
          <Btn icon="Plus" onClick={() => setOwnForm({ editing: null })}>
            {x("নতুন প্যাকেজ", "New package")}
          </Btn>
        )}
      </div>
      {packages.length === 0 ? (
        <Empty
          icon="GraduationCap"
          title={x("কোনো প্যাকেজ নেই", "No packages")}
          text={x(
            "উপরে নতুন প্যাকেজ বোতাম থেকে প্রথম প্যাকেজটি বানান।",
            "Create the first package with the New package button above.",
          )}
        />
      ) : visible.length === 0 ? (
        <Empty
          icon="GraduationCap"
          title={x("মিল পাওয়া যায়নি", "No match")}
          text={x("এই নামে কোনো প্যাকেজ নেই।", "No package matches this search.")}
        />
      ) : (
        <div className="grid gap-3">
          {visible.map((pkg) => (
            <article key={pkg.id} className="bg-surface border border-line rounded-lg p-4 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0 grid gap-1">
                <p className="font-bold">
                  {lang === "bn" ? pkg.nameBn : pkg.nameEn}
                  <span className="text-muted font-normal">
                    {" · "}
                    {x(`${n(pkg.days)} দিন`, `${pkg.days} day(s)`)}
                    {" · "}
                    {pkg.price === 0 ? x("ফ্রি", "Free") : <Money v={pkg.price} />}
                    {" · "}
                    {x(`ক্রম ${n(pkg.sortOrder ?? 0)}`, `sort ${pkg.sortOrder}`)}
                  </span>
                </p>
                <p className="text-[13px] text-muted">
                  {lang === "bn" ? pkg.nameEn : pkg.nameBn}
                </p>
              </div>
              <span className="flex items-center gap-2 text-[14px]">
                {x("চালু", "Active")}
                <Switch
                  on={pkg.isActive}
                  ariaLabel={x("চালু", "Active")}
                  onChange={() => toggle.mutate(pkg)}
                />
              </span>
              <Btn size="sm" v="secondary" icon="Pencil" onClick={() => editPackage(pkg)}>
                {x("এডিট", "Edit")}
              </Btn>
              <Btn size="sm" v="ghost" onClick={() => pkg.id && remove.mutate(pkg.id)}>
                {x("ডিলিট", "Delete")}
              </Btn>
            </article>
          ))}
        </div>
      )}
      {activeForm && (
        <PackageFormModal
          key={activeForm.editing?.id ?? "new"}
          editing={activeForm.editing}
          onClose={closeForm}
          onSaved={() => {
            closeForm();
            refresh();
          }}
        />
      )}
    </div>
  );
}

function PackageFormModal({
  editing,
  onClose,
  onSaved,
}: {
  editing: TutorFeePackage | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const x = useT2();
  const [form, setForm] = useState({
    nameBn: editing?.nameBn ?? "",
    nameEn: editing?.nameEn ?? "",
    days: String(editing?.days ?? 30),
    price: String(editing?.price ?? 100),
    isActive: editing?.isActive ?? true,
    sortOrder: String(editing?.sortOrder ?? ""),
  });
  const save = useMutation({
    mutationFn: () => {
      const body = {
        nameBn: form.nameBn,
        nameEn: form.nameEn,
        days: Number(form.days),
        price: Number(form.price),
        isActive: form.isActive,
        sortOrder: form.sortOrder ? Number(form.sortOrder) : undefined,
      };
      return editing
        ? apiSend(`/api/admin/tutors/packages/${editing.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          })
        : apiSend("/api/admin/tutors/packages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
    },
    onSuccess: () => {
      toast.success(x("প্যাকেজ সেভ হয়েছে", "Package saved"));
      onSaved();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <ModalOverlay onClose={onClose} closeLabel={x("বন্ধ", "Close")} width="w-full sm:w-2/3 lg:w-1/2">
      <Modal
        onClose={onClose}
        closeLabel={x("বন্ধ", "Close")}
        title={editing ? x("প্যাকেজ সম্পাদনা", "Edit package") : x("নতুন প্যাকেজ", "New package")}
        w="w-full"
        foot={
          <>
            <Btn v="secondary" onClick={onClose}>
              {x("ক্যানসেল", "Cancel")}
            </Btn>
            <Btn st={save.isPending ? "disabled" : "default"} onClick={() => save.mutate()}>
              {editing ? x("সেভ করুন", "Save") : x("প্যাকেজ বানান", "Create package")}
            </Btn>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={x("নাম (বাংলা)", "Name (Bangla)")}>
            <input className={inputCls} value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} placeholder="১ মাস" />
          </Field>
          <Field label={x("নাম (English)", "Name (English)")}>
            <input className={inputCls} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} placeholder="1 month" />
          </Field>
          <Field label={x("মেয়াদ (দিন)", "Duration (days)")}>
            <input className={inputCls} inputMode="numeric" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} />
          </Field>
          <Field label={x("দাম (টাকা, ০ = ফ্রি)", "Price (BDT, 0 = free)")}>
            <input className={inputCls} inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </Field>
          <Field label={x("ক্রম", "Sort order")}>
            <input className={inputCls} inputMode="numeric" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
          </Field>
          <span className="flex items-center gap-2 text-[14px] self-end pb-2">
            {x("চালু", "Active")}
            <Switch
              on={form.isActive}
              ariaLabel={x("চালু", "Active")}
              onChange={(v) => setForm({ ...form, isActive: v })}
            />
          </span>
        </div>
      </Modal>
    </ModalOverlay>
  );
}
