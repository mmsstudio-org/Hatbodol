// HatBadal — admin blog list (Phase 5).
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
import { Badge, Btn, Chip, Modal, Pagination, SkeletonBlock } from "@/components/ui";
import { AdminTitle, formatAdminDate } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import type { ApiBlogCard } from "@/lib/blog";
import FramedImage, { ImageFrame } from "@/components/FramedImage";

const PER_PAGE = 10;

const FILTERS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["DRAFT", ["ড্রাফট", "Draft"]],
  ["PUBLISHED", ["পাবলিশড", "Published"]],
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
            {x("সার্চ", "Search")}
          </Btn>
        </span>
      </div>

      {loading ? (
        <div
          className="grid gap-3 xl:grid-cols-2"
          aria-busy="true"
          aria-label={x("ব্লগ পোস্ট লোড হচ্ছে", "Loading blog posts")}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <div
              key={i}
              className="grid gap-4 rounded-lg border border-line bg-surface p-3 sm:grid-cols-[200px_1fr]"
              aria-hidden
            >
              <SkeletonBlock className="aspect-video w-full" />
              <div className="grid content-start gap-2">
                <SkeletonBlock className="h-5 w-3/5" />
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-4 w-4/5" />
                <SkeletonBlock className="h-3.5 w-2/5" />
                <SkeletonBlock className="mt-2 h-9 w-3/5" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface px-4 py-6">
          <p className="text-[14px] text-muted">
            {x("কোনো পোস্ট পাওয়া যায়নি।", "No posts found.")}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {items.map((p) => {
            const published = p.status === "PUBLISHED";
            return (
              <article
                key={p.id}
                className="flex h-full flex-col gap-4 rounded-lg border border-line bg-surface p-3"
              >
                <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                <Link
                  href={`/admin/blog/${p.id}`}
                  className="relative block w-full"
                  aria-label={p.titleBn}
                >
                  {p.coverImageUrl ? (
                    <FramedImage
                      src={p.coverImageUrl}
                      alt=""
                      sizes="200px"
                      mode="crop-reveal"
                      className="rounded-md border border-line"
                    />
                  ) : (
                    <ImageFrame className="rounded-md border border-line">
                      <span className="grid h-full w-full place-items-center p-3 text-center">
                        <span className="font-serif text-[15px] font-bold leading-snug line-clamp-3">
                          {p.titleBn}
                        </span>
                      </span>
                    </ImageFrame>
                  )}
                </Link>
                <div className="flex min-w-0 flex-col">
                  <div className="flex items-center justify-between gap-2">
                    {published ? (
                      <Badge t="ok" icon="Check">
                        {x("পাবলিশড", "Published")}
                      </Badge>
                    ) : (
                      <Badge t="mute">{x("ড্রাফট", "Draft")}</Badge>
                    )}
                    <span className="shrink-0 text-[12.5px] text-muted">
                      {fmt(published ? p.publishedAt : p.createdAt)}
                    </span>
                  </div>
                  <Link
                    href={`/admin/blog/${p.id}`}
                    className="mt-2 font-semibold text-[15.5px] leading-snug hover:text-accent line-clamp-2"
                  >
                    {p.titleBn}
                  </Link>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted line-clamp-2">
                    {p.excerpt}
                  </p>
                  <p className="mt-2 truncate text-[12px] text-muted">
                    {p.category}
                    {p.authorName ? ` · ${p.authorName}` : ""} ·{" "}
                    {num(p.readingMinutes, lang)}{" "}
                    {x("মিনিটে পড়া যায়", "min read")}
                  </p>
                </div>
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <Link
                      href={`/admin/blog/${p.id}`}
                      className="inline-flex h-9 items-center rounded-[6px] border border-line px-3 text-[13px] font-semibold hover:bg-surface2"
                    >
                      {x("এডিট", "Edit")}
                    </Link>
                    {published ? (
                      <a
                        href={`/blog/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center rounded-[6px] border border-line px-3 text-[13px] font-semibold hover:bg-surface2"
                      >
                        {x("লাইভ দেখুন", "View live")}
                      </a>
                    ) : (
                      <span
                        aria-disabled="true"
                        title={x(
                          "খসড়া পোস্ট লাইভে দেখা যায় না। আগে প্রকাশ করুন।",
                          "A draft has no live page. Publish it first.",
                        )}
                        className="inline-flex h-9 cursor-not-allowed items-center rounded-[6px] border border-line px-3 text-[13px] font-semibold text-muted opacity-50"
                      >
                        {x("লাইভ দেখুন", "View live")}
                      </span>
                    )}
                    {published ? (
                      <Btn
                        size="sm"
                        v="secondary"
                        onClick={() => void act(p.id, "unpublish")}
                      >
                        {x("আনপাবলিশ করুন", "Unpublish")}
                      </Btn>
                    ) : (
                      <Btn size="sm" onClick={() => void act(p.id, "publish")}>
                        {x("প্রকাশ করুন", "Publish")}
                      </Btn>
                    )}
                    <span className="flex-1" />
                    <Btn
                      size="sm"
                      v="danger"
                      icon="Trash2"
                      onClick={() => setDeleteTarget(p)}
                    >
                      {x("ডিলিট", "Delete")}
                    </Btn>
                </div>
              </article>
            );
          })}
        </div>
      )}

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
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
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
                    {x("ক্যানসেল", "Cancel")}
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
