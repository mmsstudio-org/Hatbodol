// HatBodol — admin blog editor (Phase 5). Create or edit one post.
// Save keeps the post a DRAFT; publishing is a separate explicit
// button (PATCH action publish). Cover image: upload (client-side
// optimised, POST /api/uploads) or a Google Drive link.

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useT2 } from "@/lib/i18n";
import { Btn, Toast } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import RichTextEditor from "./RichTextEditor";
import { driveDirectUrl, optimiseImageFile } from "@/lib/media";
import { isValidTiptapDoc } from "@/lib/blog";
import type { ApiBlogCard } from "@/lib/blog";

const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";
const labelCls = "text-[13px] font-medium";

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export default function BlogEditor({ postId }: { postId?: string }) {
  const x = useT2();
  const router = useRouter();
  const [loading, setLoading] = useState(!!postId);
  const [titleBn, setTitleBn] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [category, setCategory] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [driveInput, setDriveInput] = useState("");
  const [content, setContent] = useState<Record<string, unknown>>(EMPTY_DOC);
  const [editorKey, setEditorKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!postId) return;
    let cancelled = false;
    fetch(`/api/admin/blog/${postId}`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { item: ApiBlogCard; content: unknown };
        setTitleBn(data.item.titleBn);
        setTitleEn(data.item.titleEn ?? "");
        setExcerpt(data.item.excerpt);
        setCategory(data.item.category);
        setTagsInput(data.item.tags.join(", "));
        setCoverUrl(data.item.coverImageUrl ?? "");
        if (isValidTiptapDoc(data.content)) {
          setContent(data.content);
        }
        setEditorKey((k) => k + 1);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(x("পোস্টটি লোড হয়নি।", "Could not load the post."));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [postId, x]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const tags = tagsInput
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 10);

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
    setSaving(true);
    try {
      const payload = {
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim() || null,
        excerpt: excerpt.trim(),
        category: category.trim(),
        tags,
        coverImageUrl: coverUrl.trim() || null,
        content,
      };
      const res = await fetch(
        postId ? `/api/admin/blog/${postId}` : "/api/admin/blog",
        {
          method: postId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const d = (await res.json()) as { item?: ApiBlogCard; error?: string };
      if (!res.ok || !d.item) {
        setError(d.error ?? x("সংরক্ষণ হয়নি।", "Could not save."));
        return null;
      }
      setToast(x("খসড়া সংরক্ষিত হয়েছে।", "Draft saved."));
      return d.item.id;
    } catch {
      setError(x("সংরক্ষণ হয়নি। আবার চেষ্টা করুন।", "Could not save. Try again."));
      return null;
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    const id = postId ?? (await save());
    if (!id) return;
    setPublishing(true);
    try {
      const res = await fetch(`/api/admin/blog/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish" }),
      });
      if (!res.ok) throw new Error("publish failed");
      setToast(x("পোস্টটি প্রকাশিত হয়েছে।", "Post published."));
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
      const optimised = await optimiseImageFile(file);
      const form = new FormData();
      form.append("file", optimised);
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const d = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !d.url) throw new Error(d.error ?? "upload failed");
      setCoverUrl(d.url);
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
    setDriveInput("");
  };

  if (loading) {
    return <p className="text-[14px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>;
  }

  return (
    <div>
      <AdminTitle
        title={postId ? x("পোস্ট সম্পাদনা", "Edit post") : x("নতুন পোস্ট", "New post")}
        sub={x("প্রকাশের আগে সবসময় খসড়া হিসেবে সংরক্ষিত হয়", "Always saved as a draft before publishing")}
      />

      {error && (
        <p className="mb-4 px-4 py-3 rounded-lg bg-bad-s border border-bad/40 text-[14px]">
          {error}
        </p>
      )}

      <div className="grid gap-4">
        <Card className="grid gap-3">
          <label className="grid gap-1">
            <span className={labelCls}>{x("শিরোনাম (বাংলা)", "Title (Bangla)")} *</span>
            <input value={titleBn} onChange={(e) => setTitleBn(e.target.value)} className={inputCls} />
          </label>
          <label className="grid gap-1">
            <span className={labelCls}>{x("শিরোনাম (ইংরেজি, ঐচ্ছিক)", "Title (English, optional)")}</span>
            <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className={inputCls} />
          </label>
          <label className="grid gap-1">
            <span className={labelCls}>{x("সংক্ষিপ্ত বিবরণ", "Excerpt")} *</span>
            <textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent resize-y"
            />
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="grid gap-1">
              <span className={labelCls}>{x("বিভাগ", "Category")} *</span>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={x("যেমন: নিরাপত্তা, গাইড", "e.g. Safety, Guide")}
                className={inputCls}
              />
            </label>
            <label className="grid gap-1">
              <span className={labelCls}>{x("ট্যাগ (কমা দিয়ে আলাদা করুন)", "Tags (comma separated)")}</span>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder={x("যেমন: বই, ময়মনসিংহ", "e.g. books, Mymensingh")}
                className={inputCls}
              />
            </label>
          </div>
        </Card>

        <Card className="grid gap-3">
          <span className={labelCls}>{x("কভার ছবি", "Cover image")}</span>
          {coverUrl ? (
            <div className="grid gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverUrl} alt="" className="w-full rounded-lg border border-line" />
              <Btn size="sm" v="ghost" onClick={() => setCoverUrl("")}>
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
            {saving ? x("সংরক্ষণ হচ্ছে…", "Saving…") : x("খসড়া সংরক্ষণ করুন", "Save draft")}
          </Btn>
          <Btn
            v="secondary"
            st={publishing ? "disabled" : "default"}
            onClick={() => void publish()}
          >
            {publishing ? x("প্রকাশ হচ্ছে…", "Publishing…") : x("প্রকাশ করুন", "Publish")}
          </Btn>
          <Btn v="ghost" onClick={() => router.push("/admin/blog")}>
            {x("বাতিল", "Cancel")}
          </Btn>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <Toast>{toast}</Toast>
        </div>
      )}
    </div>
  );
}
