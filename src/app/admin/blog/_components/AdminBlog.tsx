// HatBodol — admin blog list (Phase 5).
// Draft / Published filter, debounced search over every field,
// pagination. Publish and
// unpublish are explicit admin actions; deleting keeps the audit entry.
// Writing is admin-only; the API enforces it too.

"use client";

import { toast } from "react-toastify";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import { Badge, Btn, Chip, Modal, Pagination, SkeletonTable } from "@/components/ui";
import { AdminTitle, Card, formatAdminDate } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import type { ApiBlogCard } from "@/lib/blog";

const PER_PAGE = 10;

const FILTERS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["DRAFT", ["খসড়া", "Draft"]],
  ["PUBLISHED", ["প্রকাশিত", "Published"]],
];

export default function AdminBlog() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ApiBlogCard | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Set when the delete API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries the same delete once.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  const { data, isFetching: loading } = useQuery({
    queryKey: ["admin", "blog", status, q, page],
    queryFn: () =>
      apiGet<{
        items: ApiBlogCard[];
        total: number;
        totalPages: number;
      }>(
        `/api/admin/blog?status=${status}&q=${encodeURIComponent(q)}&page=${page}&perPage=${PER_PAGE}`,
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const changeStatus = (s: string) => {
    setStatus(s);
    setPage(1);
  };

  const changePage = (p: number) => {
    setPage(p);
  };

  const search = () => {
    setQ(qInput.trim());
    setPage(1);
  };

  // Debounced: typing searches after 350ms of quiet, combining
  // with the status filter; Enter / the button still work at once.
  useEffect(() => {
    const next = qInput.trim();
    if (next === q) return;
    const t = setTimeout(() => {
      setQ(next);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [qInput, q]);

  const actMutation = useMutation({
    mutationFn: (values: { id: string; action: "publish" | "unpublish" }) =>
      apiSend(`/api/admin/blog/${values.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: values.action }),
      }),
    onSuccess: (_d, values) => {
      toast.success(
        values.action === "publish"
          ? x("পোস্টটি প্রকাশিত হয়েছে।", "Post published.")
          : x("পোস্টটি খসড়ায় ফেরত নেওয়া হয়েছে।", "Post moved back to draft."),
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "blog"] });
      void queryClient.invalidateQueries({ queryKey: ["blog"] });
    },
    onError: () => {
      toast.error(x("কাজটি হয়নি। আবার চেষ্টা করুন।", "That did not work. Try again."));
    },
  });

  const act = (id: string, action: "publish" | "unpublish") => {
    actMutation.mutate({ id, action });
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/blog/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (await responseNeedsTotp(res)) {
        setTotpRetry(() => () => void doDelete());
        return;
      }
      if (!res.ok) throw new Error("delete failed");
      setDeleteTarget(null);
      toast.success(x("পোস্টটি মোছা হয়েছে।", "Post deleted."));
      void queryClient.invalidateQueries({ queryKey: ["admin", "blog"] });
      void queryClient.invalidateQueries({ queryKey: ["blog"] });
    } catch {
      toast.error(x("মোছা যায়নি। আবার চেষ্টা করুন।", "Could not delete. Try again."));
    } finally {
      setDeleting(false);
    }
  };

  const fmt = (iso: string | null) =>
    iso ? formatAdminDate(iso, lang) : x("তারিখ নেই", "No date");

  return (
    <div>
      <AdminTitle
        title={x("ব্লগ", "Blog")}
        sub={x(
          `গাইড ও ঘোষণা লিখুন, প্রকাশ করুন · মোট ${num(total, lang)}টি পোস্ট`,
          `Write and publish guides and announcements · ${total} posts in total`,
        )}
        actions={
          <Link
            href="/admin/blog/new"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[6px] bg-accent text-accent-c font-semibold text-[14px] hover:bg-accent-h"
          >
            {x("নতুন পোস্ট", "New post")}
          </Link>
        }
      />

      <div className="flex gap-2 flex-wrap mb-4">
        {FILTERS.map(([k, label]) => (
          <Chip key={k} on={status === k} onClick={() => changeStatus(k)}>
            {x(label[0], label[1])}
          </Chip>
        ))}
        <span className="flex-1" />
        <span className="flex gap-2">
          <input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") search();
            }}
            placeholder={x("শিরোনাম, slug, লেখক, category, tag খুঁজুন", "Search title, slug, author, category, tag")}
            className="h-11 px-3 rounded-[6px] bg-surface border border-line outline-none text-[14px] focus:border-accent w-64"
          />
          <Btn size="sm" onClick={search} icon="Search">
            {x("খুঁজুন", "Search")}
          </Btn>
        </span>
      </div>

      <Card className="p-0 overflow-hidden">
        {loading ? (
<SkeletonTable rows={6} columns={4} label={x("ব্লগ পোস্ট লোড হচ্ছে", "Loading blog posts")} className="rounded-none border-0" />
        ) : items.length === 0 ? (
          <p className="px-4 py-6 text-[14px] text-muted">
            {x("কোনো পোস্ট পাওয়া যায়নি।", "No posts found.")}
          </p>
        ) : (
          items.map((p) => (
            <div
              key={p.id}
              className="px-4 py-3 border-t border-line first:border-t-0 grid gap-1 md:grid-cols-[1fr_110px_130px_190px] md:items-center"
            >
              <div className="min-w-0">
                <Link
                  href={`/admin/blog/${p.id}`}
                  className="font-semibold text-[15px] hover:text-accent truncate block"
                >
                  {p.titleBn}
                </Link>
                <p className="text-[13px] text-muted truncate">{p.excerpt}</p>
                <p className="text-[12px] text-muted">
                  {p.category}
                  {p.authorName ? ` · ${p.authorName}` : ""} ·{" "}
                  {num(p.readingMinutes, lang)} {x("মিনিটে পড়া যায়", "min read")}
                </p>
              </div>
              <span>
                {p.publishedAt ? (
                  <Badge t="ok" icon="Check">
                    {x("প্রকাশিত", "Published")}
                  </Badge>
                ) : (
                  <Badge t="mute">{x("খসড়া", "Draft")}</Badge>
                )}
              </span>
              <span className="text-[13px] text-muted">
                {fmt(p.publishedAt ?? p.createdAt)}
              </span>
              <span className="flex gap-2 flex-wrap">
                <Link
                  href={`/admin/blog/${p.id}`}
                  className="inline-flex items-center h-9 px-3 rounded-[6px] border border-line font-semibold text-[13px] hover:bg-surface2"
                >
                  {x("সম্পাদনা", "Edit")}
                </Link>
                {p.publishedAt ? (
                  <Btn size="sm" v="secondary" onClick={() => void act(p.id, "unpublish")}>
                    {x("খসড়ায় নিন", "Unpublish")}
                  </Btn>
                ) : (
                  <Btn size="sm" onClick={() => void act(p.id, "publish")}>
                    {x("প্রকাশ করুন", "Publish")}
                  </Btn>
                )}
                <Btn size="sm" v="danger" icon="Trash2" onClick={() => setDeleteTarget(p)}>
                  {x("মুছুন", "Delete")}
                </Btn>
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

      {deleteTarget && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setDeleteTarget(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full">
            <Modal
              onClose={() => setDeleteTarget(null)}
              closeLabel={x("বন্ধ", "Close")}
              title={x("পোস্ট মুছবেন?", "Delete this post?")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setDeleteTarget(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn v="danger" st={deleting ? "disabled" : "default"} onClick={() => void doDelete()}>
                    {x("মুছে ফেলুন", "Delete")}
                  </Btn>
                </>
              }
            >
              <p className="text-[14px]">
                {x("এই পোস্টটি মুছে যাবে। অডিট লগে রেকর্ড থাকবে।", "This post will be deleted. The audit log keeps a record.")}
              </p>
              <p className="text-[14px] font-semibold mt-2">{deleteTarget.titleBn}</p>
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
