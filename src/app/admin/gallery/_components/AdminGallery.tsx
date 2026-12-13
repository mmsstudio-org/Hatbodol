// HatBodol — admin Gallery management (13 Dec 2026).
// Photos and YouTube videos in one list: create/edit in a
// modal (type toggle, title BN/EN, rich-text description BN/EN,
// YouTube URL or photo upload), visible toggle, manual reorder
// with up/down buttons, delete behind the 2FA window. Permission
// admin.gallery; the API enforces it too.

"use client";

import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useLang, useT2 } from "@/lib/i18n";
import { optimiseImageFile, youtubeVideoId } from "@/lib/media";
import type {
  AdminGalleryItem,
  GalleryType,
} from "@/lib/gallery";
import { Badge, Btn, Chip, Modal, Pagination, Switch, SkeletonBlock } from "@/components/ui";
import { AdminTitle, formatAdminDate } from "@/app/admin/_components/AdminUI";
import GalleryThumb from "@/components/gallery/GalleryThumb";
import { tiptapText } from "@/lib/blog";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import RichTextEditor from "@/app/admin/blog/_components/RichTextEditor";

const PER_PAGE = 10;
const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";
const labelCls = "text-[13px] font-semibold text-muted";

interface FormState {
  id: string | null;
  type: GalleryType;
  titleBn: string;
  titleEn: string;
  descriptionBn: unknown;
  descriptionEn: unknown;
  youtubeUrl: string;
  photoUrl: string;
  photoStorageKey: string | null;
  photoProviderId: string | null;
  photoSizeBytes: number | null;
  isPublished: boolean;
}

function blankForm(): FormState {
  return {
    id: null,
    type: "VIDEO",
    titleBn: "",
    titleEn: "",
    descriptionBn: EMPTY_DOC,
    descriptionEn: EMPTY_DOC,
    youtubeUrl: "",
    photoUrl: "",
    photoStorageKey: null,
    photoProviderId: null,
    photoSizeBytes: null,
    isPublished: true,
  };
}

function formFrom(item: AdminGalleryItem): FormState {
  return {
    id: item.id,
    type: item.type,
    titleBn: item.titleBn,
    titleEn: item.titleEn ?? "",
    descriptionBn: item.descriptionBn ?? EMPTY_DOC,
    descriptionEn: item.descriptionEn ?? EMPTY_DOC,
    youtubeUrl: item.youtubeUrl ?? "",
    photoUrl: item.photoUrl ?? "",
    photoStorageKey: item.photoStorageKey,
    photoProviderId: item.photoProviderId,
    photoSizeBytes: item.photoSizeBytes,
    isPublished: item.isPublished,
  };
}

export default function AdminGallery() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<FormState | null>(null);
  const [descLang, setDescLang] = useState<"bn" | "en">("bn");
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<AdminGalleryItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data, isFetching: loading } = useQuery({
    queryKey: ["admin", "gallery", page],
    queryFn: () =>
      apiGet<{
        items: AdminGalleryItem[];
        total: number;
        totalPages: number;
      }>(`/api/admin/gallery?page=${page}&perPage=${PER_PAGE}`),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "gallery"] });
    void queryClient.invalidateQueries({ queryKey: ["gallery"] });
  };

  const saveMutation = useMutation({
    mutationFn: (f: FormState) =>
      apiSend(
        f.id ? `/api/admin/gallery/${f.id}` : "/api/admin/gallery",
        {
          method: f.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: f.type,
            titleBn: f.titleBn,
            titleEn: f.titleEn,
            descriptionBn: f.descriptionBn,
            descriptionEn: f.descriptionEn,
            youtubeUrl: f.youtubeUrl,
            photoUrl: f.photoUrl,
            photoStorageKey: f.photoStorageKey,
            photoProviderId: f.photoProviderId,
            photoSizeBytes: f.photoSizeBytes,
            isPublished: f.isPublished,
          }),
        },
      ),
    onSuccess: () => {
      toast.success(x("সংরক্ষণ হয়েছে।", "Saved."));
      setForm(null);
      invalidate();
    },
    onError: (e) =>
      toast.error(
        e instanceof Error && e.message
          ? e.message
          : x("সংরক্ষণ হয়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
      ),
  });

  const patchMutation = useMutation({
    mutationFn: (args: { id: string; body: Record<string, unknown> }) =>
      apiSend(`/api/admin/gallery/${args.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(args.body),
      }),
    onSuccess: invalidate,
    onError: () =>
      toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")),
  });

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    try {
      const optimised = await optimiseImageFile(file);
      const body = new FormData();
      body.append("file", optimised);
      body.append("kind", "gallery");
      const res = await fetch("/api/uploads", { method: "POST", body });
      const d = (await res.json()) as {
        url?: string;
        storageKey?: string;
        providerId?: string;
        sizeBytes?: number;
        error?: string;
      };
      if (!res.ok || !d.url) throw new Error(d.error ?? "upload failed");
      setForm((f) =>
        f
          ? {
              ...f,
              photoUrl: d.url ?? "",
              photoStorageKey: d.storageKey ?? null,
              photoProviderId: d.providerId ?? null,
              photoSizeBytes: d.sizeBytes ?? null,
            }
          : f,
      );
    } catch {
      toast.error(
        x(
          "ছবি আপলোড হয়নি। Storage সেটআপ আছে কিনা দেখুন।",
          "Photo upload failed. Check the storage setup.",
        ),
      );
    } finally {
      setUploading(false);
    }
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/gallery/${deleteTarget.id}`,
        { method: "DELETE" },
      );
      if (await responseNeedsTotp(res)) {
        setTotpRetry(() => () => void doDelete());
        return;
      }
      if (!res.ok) throw new Error("delete failed");
      setDeleteTarget(null);
      toast.success(x("মুছে ফেলা হয়েছে।", "Deleted."));
      invalidate();
    } catch {
      toast.error(x("মোছা যায়নি। আবার চেষ্টা করুন।", "Could not delete. Try again."));
    } finally {
      setDeleting(false);
    }
  };

  const formVideoId = form ? youtubeVideoId(form.youtubeUrl) : null;

  return (
    <div>
      <AdminTitle
        title={x("গ্যালারি", "Gallery")}
        sub={x(
          "ছবি ও YouTube ভিডিও: হোম পেজ ও গ্যালারি পেজে দেখাবে",
          "Photos and YouTube videos for the home page and Gallery page",
        )}
        actions={
          <Btn
            icon="Plus"
            onClick={() => {
              setDescLang("bn");
              setForm(blankForm());
            }}
          >
            {x("নতুন আইটেম", "New item")}
          </Btn>
        }
      />

      {loading ? (
        <div
          className="grid gap-3 xl:grid-cols-2"
          aria-busy="true"
          aria-label={x("গ্যালারি লোড হচ্ছে", "Loading gallery")}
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
                <SkeletonBlock className="mt-2 h-9 w-3/5" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface px-4 py-6">
          <p className="text-[14px] text-muted">
            {x(
              "এখনো কিছু নেই। প্রথম ছবি বা ভিডিও যোগ করুন।",
              "Nothing yet. Add the first photo or video.",
            )}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {items.map((item, i) => {
            const description = tiptapText(
              lang === "en"
                ? (item.descriptionEn ?? item.descriptionBn)
                : (item.descriptionBn ?? item.descriptionEn),
            ).trim();
            return (
              <article
                key={item.id}
                className="grid h-full gap-4 rounded-lg border border-line bg-surface p-3 sm:grid-cols-[200px_1fr]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setDescLang("bn");
                    setForm(formFrom(item));
                  }}
                  className="block w-full cursor-pointer overflow-hidden rounded-md border border-line text-left"
                  aria-label={item.titleBn}
                >
                  <GalleryThumb item={item} playSize={16} />
                </button>
                <div className="flex min-w-0 flex-col">
                  <div className="flex items-center justify-between gap-2">
                    {item.isPublished ? (
                      <Badge t="ok" icon="Eye">
                        {x("দেখাচ্ছে", "Visible")}
                      </Badge>
                    ) : (
                      <Badge t="mute" icon="EyeOff">
                        {x("লুকানো", "Hidden")}
                      </Badge>
                    )}
                    <span className="shrink-0 text-[12.5px] text-muted">
                      {formatAdminDate(item.createdAt, lang)}
                    </span>
                  </div>
                  <p className="mt-2 font-semibold text-[15.5px] leading-snug line-clamp-2">
                    {lang === "en" && item.titleEn
                      ? item.titleEn
                      : item.titleBn}
                  </p>
                  {description && (
                    <p className="mt-1 text-[13px] leading-relaxed text-muted line-clamp-2">
                      {description}
                    </p>
                  )}
                  <div className="min-h-3 flex-1" aria-hidden />
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                    <Btn
                      v="ghost"
                      size="sm"
                      icon="ChevronUp"
                      st={page === 1 && i === 0 ? "disabled" : "default"}
                      onClick={() =>
                        patchMutation.mutate({
                          id: item.id,
                          body: { action: "move", direction: "up" },
                        })
                      }
                    />
                    <Btn
                      v="ghost"
                      size="sm"
                      icon="ChevronDown"
                      st={
                        page === totalPages && i === items.length - 1
                          ? "disabled"
                          : "default"
                      }
                      onClick={() =>
                        patchMutation.mutate({
                          id: item.id,
                          body: { action: "move", direction: "down" },
                        })
                      }
                    />
                    <span className="mx-1 flex items-center gap-2 text-[12.5px] text-muted">
                      <Switch
                        on={item.isPublished}
                        onChange={(v) =>
                          patchMutation.mutate({
                            id: item.id,
                            body: { isPublished: v },
                          })
                        }
                      />
                      {x("দেখাবে", "Visible")}
                    </span>
                    <span className="flex-1" />
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Pencil"
                      onClick={() => {
                        setDescLang("bn");
                        setForm(formFrom(item));
                      }}
                    >
                      {x("সম্পাদনা", "Edit")}
                    </Btn>
                    <Btn
                      v="danger"
                      size="sm"
                      icon="Trash2"
                      onClick={() => setDeleteTarget(item)}
                    >
                      {x("মুছুন", "Delete")}
                    </Btn>
                  </div>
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
          onChange={setPage}
        />
      </div>

      {form && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setForm(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full sm:w-[640px]">
            <Modal
              onClose={() => setForm(null)}
              closeLabel={x("বন্ধ", "Close")}
              title={
                form.id
                  ? x("আইটেম সম্পাদনা", "Edit item")
                  : x("নতুন আইটেম", "New item")
              }
              w="w-full"
              foot={
                <>
                  <Btn v="ghost" onClick={() => setForm(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    st={
                      saveMutation.isPending || uploading
                        ? "disabled"
                        : "default"
                    }
                    onClick={() => saveMutation.mutate(form)}
                  >
                    {x("সংরক্ষণ করুন", "Save")}
                  </Btn>
                </>
              }
            >
              <div>
                <p className={`${labelCls} mb-1.5`}>{x("ধরন", "Type")}</p>
                <div className="flex gap-2">
                  <Chip
                    on={form.type === "VIDEO"}
                    onClick={() => setForm({ ...form, type: "VIDEO" })}
                  >
                    {x("YouTube ভিডিও", "YouTube video")}
                  </Chip>
                  <Chip
                    on={form.type === "PHOTO"}
                    onClick={() => setForm({ ...form, type: "PHOTO" })}
                  >
                    {x("ছবি", "Photo")}
                  </Chip>
                </div>
              </div>

              {form.type === "VIDEO" ? (
                <div>
                  <p className={`${labelCls} mb-1`}>
                    {x("YouTube লিংক", "YouTube link")}
                  </p>
                  <input
                    value={form.youtubeUrl}
                    onChange={(e) =>
                      setForm({ ...form, youtubeUrl: e.target.value })
                    }
                    placeholder="https://www.youtube.com/watch?v=…"
                    className={inputCls}
                  />
                  {form.youtubeUrl && !formVideoId && (
                    <p className="text-[13px] text-bad mt-1">
                      {x(
                        "সঠিক YouTube লিংক দিন। শুধু YouTube ভিডিওই চলবে।",
                        "Enter a valid YouTube link. Only YouTube videos are allowed.",
                      )}
                    </p>
                  )}
                  {formVideoId && (
                    <div className="mt-2 w-[min(100%,320px)] overflow-hidden rounded-md border border-line">
                      <GalleryThumb
                        item={{
                          type: "VIDEO",
                          photoUrl: null,
                          youtubeId: formVideoId,
                        }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <p className={`${labelCls} mb-1`}>{x("ছবি", "Photo")}</p>
                  {form.photoUrl && (
                    <div className="mb-2 w-[min(100%,320px)] overflow-hidden rounded-md border border-line">
                      <GalleryThumb
                        item={{
                          type: "PHOTO",
                          photoUrl: form.photoUrl,
                          youtubeId: null,
                        }}
                      />
                    </div>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadPhoto(f);
                      e.target.value = "";
                    }}
                  />
                  <Btn
                    v="secondary"
                    icon="ImagePlus"
                    st={uploading ? "disabled" : "default"}
                    onClick={() => fileRef.current?.click()}
                  >
                    {uploading
                      ? x("আপলোড হচ্ছে…", "Uploading…")
                      : form.photoUrl
                        ? x("ছবি বদলান", "Change photo")
                        : x("ছবি আপলোড করুন", "Upload photo")}
                  </Btn>
                  <p className="text-[12px] text-muted mt-1">
                    {x(
                      "১৬:৯ অনুপাতের ছবি সবচেয়ে ভালো দেখাবে, যেমন ১২০০×৬৭৫ পিক্সেল। ছবি কাটা হয় না, আসল অনুপাত থাকে, শুধু সাইজ ছোট হয়ে WebP হয় আর দেখানোর সময় ১৬:৯ ফ্রেমে সাজানো হয়।",
                      "A 16:9 photo looks best, for example 1200x675 pixels. The upload is never cropped and keeps its original ratio; only the size shrinks to WebP, and it is framed 16:9 when shown.",
                    )}
                  </p>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <p className={`${labelCls} mb-1`}>
                    {x("শিরোনাম (বাংলা)", "Title (Bangla)")}
                  </p>
                  <input
                    value={form.titleBn}
                    maxLength={200}
                    onChange={(e) =>
                      setForm({ ...form, titleBn: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <p className={`${labelCls} mb-1`}>
                    {x("শিরোনাম (English)", "Title (English)")}
                  </p>
                  <input
                    value={form.titleEn}
                    maxLength={200}
                    onChange={(e) =>
                      setForm({ ...form, titleEn: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <p className={labelCls}>{x("বিবরণ", "Description")}</p>
                  <Chip on={descLang === "bn"} onClick={() => setDescLang("bn")}>
                    বাংলা
                  </Chip>
                  <Chip on={descLang === "en"} onClick={() => setDescLang("en")}>
                    English
                  </Chip>
                </div>
                {descLang === "bn" ? (
                  <RichTextEditor
                    key={`bn-${form.id ?? "new"}`}
                    initialContent={form.descriptionBn}
                    onChange={(doc) =>
                      setForm((f) => (f ? { ...f, descriptionBn: doc } : f))
                    }
                  />
                ) : (
                  <RichTextEditor
                    key={`en-${form.id ?? "new"}`}
                    initialContent={form.descriptionEn}
                    onChange={(doc) =>
                      setForm((f) => (f ? { ...f, descriptionEn: doc } : f))
                    }
                  />
                )}
              </div>

              <label className="flex items-center justify-between gap-3">
                <span className="text-[14px]">
                  {x("সাইটে দেখাবে", "Visible on the site")}
                </span>
                <Switch
                  on={form.isPublished}
                  onChange={(v) => setForm({ ...form, isPublished: v })}
                />
              </label>
            </Modal>
          </div>
        </div>
      )}

      {deleteTarget && (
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
              title={x("আইটেম মুছবেন?", "Delete this item?")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setDeleteTarget(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    st={deleting ? "disabled" : "default"}
                    onClick={() => void doDelete()}
                  >
                    {x("মুছে ফেলুন", "Delete")}
                  </Btn>
                </>
              }
            >
              <p className="text-[14px] text-muted">
                {x(
                  "এই আইটেমটি স্থায়ীভাবে মুছে যাবে। ছবি হলে ফাইলটাও storage থেকে মুছে যাবে।",
                  "This item will be permanently deleted. For a photo, the file is removed from storage too.",
                )}
              </p>
              <p className="font-semibold text-[15px]">{deleteTarget.titleBn}</p>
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
