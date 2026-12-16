// HatBodol — admin blog editor (Phase 5). Create or edit one post.
// Save keeps the post a DRAFT; publishing is a separate explicit
// button (PATCH action publish). Cover image: upload (client-side
// optimised, POST /api/uploads) or a Google Drive link.

"use client";

import { toast } from "react-toastify";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { num, useLang, useT2 } from "@/lib/i18n";
import { BLOG_LIMITS } from "@/lib/field-limits";
import { Btn, Empty, SkeletonBlock, SkeletonForm } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import RichTextEditor from "./RichTextEditor";
import { driveDirectUrl, optimiseImageFile } from "@/lib/media";
import { isValidTiptapDoc } from "@/lib/blog";
import type { ApiBlogCard } from "@/lib/blog";
import FramedImage from "@/components/FramedImage";

const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";
const labelCls = "text-[13px] font-medium";

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export default function BlogEditor({ postId }: { postId?: string }) {
  const x = useT2();
  const lang = useLang();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [titleBn, setTitleBn] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [category, setCategory] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  // Where an uploaded cover file lives (fix batch 5), so replacing
  // it later deletes it from the right storage. Null for Drive
  // links and for covers loaded from an existing post (the server
  // keeps the stored values when these arrive null).
  const [coverMeta, setCoverMeta] = useState<{
    storageKey: string;
    providerId: string;
    sizeBytes: number;
  } | null>(null);
  const [driveInput, setDriveInput] = useState("");
  const [content, setContent] = useState<Record<string, unknown>>(EMPTY_DOC);
  const [editorKey, setEditorKey] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    data: loadedPost,
    isPending,
    isError: loadError,
    refetch: refetchPost,
  } = useQuery({
    queryKey: ["admin", "blog", postId],
    queryFn: () =>
      apiGet<{ item: ApiBlogCard; content: unknown }>(
        `/api/admin/blog/${postId}`,
      ),
    enabled: !!postId,
  });
  // A disabled query (new post, no postId) reports isPending
  // forever in TanStack Query; only an edit load may show the
  // skeleton, otherwise /admin/blog/new never renders the form.
  const loading = !!postId && isPending;
  // Prefill the editable fields once when the post loads.
  const postPrefilled = useRef(false);
  /* eslint-disable react-hooks/set-state-in-effect -- prefilling the
     form from the loaded post is intentional here. */
  useEffect(() => {
    if (loadedPost && !postPrefilled.current) {
      postPrefilled.current = true;
      setTitleBn(loadedPost.item.titleBn);
      setTitleEn(loadedPost.item.titleEn ?? "");
      setExcerpt(loadedPost.item.excerpt);
      setCategory(loadedPost.item.category);
      setAuthorName(loadedPost.item.authorNameOverride ?? "");
      setTagsInput(loadedPost.item.tags.join(", "));
      setCoverUrl(loadedPost.item.coverImageUrl ?? "");
      if (isValidTiptapDoc(loadedPost.content)) {
        setContent(loadedPost.content);
      }
      setEditorKey((k) => k + 1);
    }
  }, [loadedPost]);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (loadError) setError(x("পোস্টটি লোড হয়নি।", "Could not load the post."));
  }, [loadError, x]);

  const tags = tagsInput
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, BLOG_LIMITS.maxTags);

  /** Live "১২/২০০" counter, shown on the field label line so it
   *  stays attached to the label it belongs to. */
  const counter = (text: string, limit: number) => (
    <span className="text-[12px] text-muted tabular-nums shrink-0">
      {num(text.length, lang)}/{num(limit, lang)}
    </span>
  );
  const labelWithCounter = (label: string, text: string, limit: number) => (
    <span className="flex items-baseline justify-between gap-2">
      <span className={labelCls}>{label}</span>
      {counter(text, limit)}
    </span>
  );

  const saveMutation = useMutation({
    mutationFn: (payload: {
      titleBn: string;
      titleEn: string | null;
      excerpt: string;
      category: string;
      authorName: string | null;
      tags: string[];
      coverImageUrl: string | null;
      coverStorageKey: string | null;
      coverProviderId: string | null;
      coverSizeBytes: number | null;
      content: Record<string, unknown>;
    }) =>
      apiSend<{ item: ApiBlogCard }>(
        postId ? `/api/admin/blog/${postId}` : "/api/admin/blog",
        {
          method: postId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "blog"] });
      void queryClient.invalidateQueries({ queryKey: ["blog"] });
    },
  });
  const saving = saveMutation.isPending;

  const save = async (): Promise<string | null> => {
    setError(null);
    if (!titleBn.trim()) {
      setError(x("বাংলা শিরোনাম দিন।", "Enter the Bangla title."));
      return null;
    }
    if (!excerpt.trim()) {
      setError(x("সংক্ষিপ্ত বিবরণ দিন।", "Enter a short excerpt."));
      return null;
    }
    if (!category.trim()) {
      setError(x("বিভাগ দিন।", "Enter a category."));
      return null;
    }
    try {
      const d = await saveMutation.mutateAsync({
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim() || null,
        excerpt: excerpt.trim(),
        category: category.trim(),
        authorName: authorName.trim() || null,
        tags,
        coverImageUrl: coverUrl.trim() || null,
        coverStorageKey: coverMeta?.storageKey ?? null,
        coverProviderId: coverMeta?.providerId ?? null,
        coverSizeBytes: coverMeta?.sizeBytes ?? null,
        content,
      });
      toast.success(x("খসড়া সংরক্ষিত হয়েছে।", "Draft saved."));
      return d.item.id;
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : x("সংরক্ষণ হয়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
      );
      return null;
    }
  };

  const publishMutation = useMutation({
    mutationFn: (id: string) =>
      apiSend(`/api/admin/blog/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish" }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "blog"] });
      void queryClient.invalidateQueries({ queryKey: ["blog"] });
    },
  });

  const publish = async () => {
    const id = postId ?? (await save());
    if (!id) return;
    setPublishing(true);
    try {
      await publishMutation.mutateAsync(id);
      toast.success(x("পোস্টটি প্রকাশিত হয়েছে।", "Post published."));
      router.push("/admin/blog");
    } catch {
      setError(x("প্রকাশ হয়নি। আবার চেষ্টা করুন।", "Could not publish. Try again."));
    } finally {
      setPublishing(false);
    }
  };

  const uploadCover = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const optimised = await optimiseImageFile(file, "blog");
      const form = new FormData();
      form.append("file", optimised);
      form.append("kind", "blog-cover");
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const d = (await res.json()) as {
        url?: string;
        storageKey?: string;
        providerId?: string;
        sizeBytes?: number;
        error?: string;
      };
      if (!res.ok || !d.url) throw new Error(d.error ?? "upload failed");
      setCoverUrl(d.url);
      setCoverMeta(
        d.storageKey && d.providerId
          ? {
              storageKey: d.storageKey,
              providerId: d.providerId,
              sizeBytes: d.sizeBytes ?? 0,
            }
          : null,
      );
    } catch {
      setError(
        x("কভার ছবি আপলোড হয়নি; Drive লিংক ব্যবহার করুন।", "Cover upload failed; use a Drive link instead."),
      );
    } finally {
      setUploading(false);
    }
  };

  const useDriveCover = () => {
    const direct = driveDirectUrl(driveInput);
    if (!direct) {
      setError(x("সঠিক Drive লিংক দিন।", "Enter a valid Drive link."));
      return;
    }
    setError(null);
    setCoverUrl(direct);
    setCoverMeta(null);
    setDriveInput("");
  };

  if (loading) {
    return (
      <div className="grid gap-4" aria-busy="true" aria-label={x("ব্লগ এডিটর লোড হচ্ছে", "Loading blog editor")}>
        <div className="grid gap-2" aria-hidden>
          <SkeletonBlock className="h-8 w-56" />
          <SkeletonBlock className="h-4 w-80" />
        </div>
        <SkeletonForm fields={6} label={x("ব্লগ এডিটর লোড হচ্ছে", "Loading blog editor")} />
      </div>
    );
  }

  if (postId && loadError && !loadedPost) {
    return (
      <div className="grid gap-4">
        <AdminTitle
          title={x("পোস্ট সম্পাদনা", "Edit post")}
          sub={x("প্রকাশের আগে সবসময় খসড়া হিসেবে সংরক্ষিত হয়", "Always saved as a draft before publishing")}
        />
        <Empty
          icon="TriangleAlert"
          title={x("পোস্টটি লোড হয়নি", "Post did not load")}
          text={x("আবার চেষ্টা করুন, বা ব্লগ তালিকায় ফিরে যান।", "Please try again, or go back to the blog list.")}
          action={
            <span className="flex gap-2 flex-wrap justify-center">
              <Btn size="sm" onClick={() => void refetchPost()}>
                {x("আবার চেষ্টা", "Retry")}
              </Btn>
              <Btn size="sm" v="secondary" onClick={() => router.push("/admin/blog")}>
                {x("ব্লগ তালিকা", "Blog list")}
              </Btn>
            </span>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <AdminTitle
        title={postId ? x("পোস্ট সম্পাদনা", "Edit post") : x("নতুন পোস্ট", "New post")}
        sub={x("প্রকাশের আগে সবসময় খসড়া হিসেবে সংরক্ষিত হয়", "Always saved as a draft before publishing")}
      />

      {error && (
        <p className="mb-4 px-4 py-3 rounded-lg bg-bad-s border border-bad-b text-ink text-[14px]">
          {error}
        </p>
      )}

      <div className="grid gap-4">
        <Card className="grid gap-3">
          <label className="grid gap-1">
            {labelWithCounter(x("শিরোনাম (বাংলা)", "Title (Bangla)") + " *", titleBn, BLOG_LIMITS.titleBn)}
            <input
              value={titleBn}
              maxLength={BLOG_LIMITS.titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="grid gap-1">
            {labelWithCounter(x("শিরোনাম (ইংরেজি, ঐচ্ছিক)", "Title (English, optional)"), titleEn, BLOG_LIMITS.titleEn)}
            <input
              value={titleEn}
              maxLength={BLOG_LIMITS.titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="grid gap-1">
            {labelWithCounter(x("সংক্ষিপ্ত বিবরণ", "Excerpt") + " *", excerpt, BLOG_LIMITS.excerpt)}
            <textarea
              value={excerpt}
              maxLength={BLOG_LIMITS.excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent resize-y"
            />
          </label>
          <div className="grid sm:grid-cols-2 gap-3 items-start">
            <label className="grid gap-1 content-start">
              {labelWithCounter(x("ক্যাটাগরি", "Category") + " *", category, BLOG_LIMITS.category)}
              <input
                value={category}
                maxLength={BLOG_LIMITS.category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={x("যেমন: নিরাপত্তা, গাইড", "e.g. Safety, Guide")}
                className={inputCls}
              />
              </label>
            <label className="grid gap-1 content-start">
              {labelWithCounter(x("লেখকের নাম (ঐচ্ছিক)", "Author name (optional)"), authorName, BLOG_LIMITS.authorName)}
              <input
                value={authorName}
                maxLength={BLOG_LIMITS.authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={x("যেমন: হাতবদল টিম", "e.g. HatBodol Team")}
                className={inputCls}
              />
              <span className="text-[12px] text-muted">
                {x(
                  "খালি রাখলে আপনার নিজের নাম দেখাবে। নাম দিলে সেটাই লেখক হিসেবে দেখাবে।",
                  "Leave empty to show your own name. A name here is shown as the author instead.",
                )}
              </span>
            </label>
            <label className="grid gap-1 sm:col-span-2">
              <span className="flex items-baseline justify-between gap-2">
                <span className={labelCls}>{x("ট্যাগ (কমা দিয়ে আলাদা করুন)", "Tags (comma separated)")}</span>
                <span className="text-[12px] text-muted tabular-nums shrink-0">
                  {num(tags.length, lang)}/{num(BLOG_LIMITS.maxTags, lang)} {x("ট্যাগ", "tags")}
                </span>
              </span>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder={x("যেমন: বই, টিউটর", "e.g. books, tutors")}
                className={inputCls}
              />
            </label>
          </div>
        </Card>

        <Card className="grid gap-3">
          <span className={labelCls}>{x("কভার ছবি", "Cover image")}</span>
          <p className="text-[12.5px] text-muted leading-relaxed">
            {x(
              "লেখার পাতায় কভার ২:১ ফ্রেমে আর কার্ডে ১৬:৯ ফ্রেমে মাঝখান থেকে সাজিয়ে দেখাবে, যেমন ১২০০×৬০০ পিক্সেল ছবি ভালো দেখাবে। আপলোড করা ছবি কাটা হয় না, hover করলে পুরো ছবিটাই দেখা যাবে।",
              "The cover shows centre-framed at 2:1 on the article page and 16:9 on cards, so an image like 1200x600 pixels looks best. The upload itself is never cropped, and hovering reveals the full image.",
            )}
          </p>
          {coverUrl ? (
            <div className="grid gap-2">
              <div className="w-[min(100%,640px)]">
                <FramedImage
                  src={coverUrl}
                  alt=""
                  sizes="640px"
                  mode="crop-reveal"
                  aspectClass="aspect-[2/1]"
                  className="rounded-lg border border-line"
                />
              </div>
              <Btn
                size="sm"
                v="secondary"
                icon="Trash2"
                onClick={() => {
                  setCoverUrl("");
                  setCoverMeta(null);
                }}
              >
                {x("ছবি সরান", "Remove image")}
              </Btn>
            </div>
          ) : (
            <p className="text-[13px] text-muted">
              {x("কভার ছবি না দিলে শিরোনাম দিয়ে তৈরি কভার দেখাবে।", "Without a cover image, a title cover is shown instead.")}
            </p>
          )}
          <div className="flex gap-2 flex-wrap">
            <Btn size="sm" v="secondary" icon="Upload" st={uploading ? "disabled" : "default"} onClick={() => fileRef.current?.click()}>
              {uploading ? x("আপলোড হচ্ছে…", "Uploading…") : x("ছবি আপলোড", "Upload image")}
            </Btn>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadCover(f);
                e.target.value = "";
              }}
            />
            <input
              value={driveInput}
              maxLength={BLOG_LIMITS.coverImageUrl}
              onChange={(e) => setDriveInput(e.target.value)}
              placeholder={x("Google Drive লিংক", "Google Drive link")}
              className="flex-1 min-w-52 h-10 px-3 rounded-[6px] bg-surface border border-line outline-none text-[14px] focus:border-accent"
            />
            <Btn size="sm" v="secondary" onClick={useDriveCover}>
              {x("Drive লিংক ব্যবহার", "Use Drive link")}
            </Btn>
          </div>
        </Card>

        <div>
          <p className={`${labelCls} mb-1`}>{x("লেখা", "Content")}</p>
          <RichTextEditor
            key={editorKey}
            initialContent={content}
            onChange={(doc) => setContent(doc)}
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <Btn
            st={saving ? "disabled" : "default"}
            onClick={() => {
              void save().then((id) => {
                if (id && !postId) router.push(`/admin/blog/${id}`);
              });
            }}
          >
            {saving ? x("সংরক্ষণ হচ্ছে…", "Saving…") : x("ড্রাফট সেভ করুন", "Save draft")}
          </Btn>
          <Btn
            v="secondary"
            st={publishing ? "disabled" : "default"}
            onClick={() => void publish()}
          >
            {publishing ? x("প্রকাশ হচ্ছে…", "Publishing…") : x("প্রকাশ করুন", "Publish")}
          </Btn>
          <Btn v="ghost" onClick={() => router.push("/admin/blog")}>
            {x("ক্যানসেল", "Cancel")}
          </Btn>
        </div>
      </div>

      
    </div>
  );
}
