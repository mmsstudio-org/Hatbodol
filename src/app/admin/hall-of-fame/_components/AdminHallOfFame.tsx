// HatBodol — admin Hall of Fame management (13 Dec 2026).
// Awards, photos and YouTube videos in one list: create/edit in a
// modal (type toggle, title BN/EN, rich-text description BN/EN,
// YouTube URL or photo upload), visible toggle, manual reorder
// with up/down buttons, delete behind the 2FA window. Permission
// admin.hall_of_fame; the API enforces it too.

"use client";

import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useLang, useT2 } from "@/lib/i18n";
import { optimiseImageFile, youtubeVideoId } from "@/lib/media";
import type {
  AdminHallOfFameItem,
  HallOfFameType,
} from "@/lib/hall-of-fame";
import { Badge, Btn, Chip, Icon, Modal, Pagination, Switch } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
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
  type: HallOfFameType;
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

function formFrom(item: AdminHallOfFameItem): FormState {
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

export default function AdminHallOfFame() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<FormState | null>(null);
  const [descLang, setDescLang] = useState<"bn" | "en">("bn");
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<AdminHallOfFameItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data, isFetching: loading } = useQuery({
    queryKey: ["admin", "hall-of-fame", page],
    queryFn: () =>
      apiGet<{
        items: AdminHallOfFameItem[];
        total: number;
        totalPages: number;
      }>(`/api/admin/hall-of-fame?page=${page}&perPage=${PER_PAGE}`),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "hall-of-fame"] });
    void queryClient.invalidateQueries({ queryKey: ["hall-of-fame"] });
  };

  const saveMutation = useMutation({
    mutationFn: (f: FormState) =>
      apiSend(
        f.id ? `/api/admin/hall-of-fame/${f.id}` : "/api/admin/hall-of-fame",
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
      apiSend(`/api/admin/hall-of-fame/${args.id}`, {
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
      const optimised = await optimiseImageFile(file, { keepRatio: true });
      const body = new FormData();
      body.append("file", optimised);
      body.append("kind", "hall-of-fame");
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
        `/api/admin/hall-of-fame/${deleteTarget.id}`,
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

  const thumb = (item: AdminHallOfFameItem) =>
    item.type === "VIDEO" && item.youtubeId
      ? `https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg`
      : item.photoUrl;

  const formVideoId = form ? youtubeVideoId(form.youtubeUrl) : null;

  return (
    <div>
      <AdminTitle
        title={x("হল অব ফেম", "Hall of Fame")}
        sub={x(
          "পুরস্কার, ছবি ও YouTube ভিডিও — হোম পেজ ও হল অব ফেম পেজে দেখাবে",
          "Awards, photos and YouTube videos for the home page and Hall of Fame page",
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

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <p className="px-4 py-6 text-[14px] text-muted">
            {x("লোড হচ্ছে…", "Loading…")}
          </p>
        ) : items.length === 0 ? (
          <p className="px-4 py-6 text-[14px] text-muted">
            {x(
              "এখনো কিছু নেই। প্রথম পুরস্কার, ছবি বা ভিডিও যোগ করুন।",
              "Nothing yet. Add the first award, photo or video.",
            )}
          </p>
        ) : (
          items.map((item, i) => (
            <div
              key={item.id}
              className="px-4 py-3 border-t border-line first:border-t-0 flex items-center gap-3"
            >
              <div className="w-20 h-14 rounded overflow-hidden shrink-0 bg-surface2 relative">
                {thumb(item) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb(item) ?? ""}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-muted">
                    <Icon n={item.type === "VIDEO" ? "Play" : "Image"} s={20} />
                  </span>
                )}
                {item.type === "VIDEO" && (
                  <span className="absolute inset-0 grid place-items-center text-white">
                    <span className="w-7 h-7 rounded-full bg-ink/55 grid place-items-center">
                      <Icon n="Play" s={14} />
                    </span>
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[15px] truncate">
                  {lang === "en" && item.titleEn ? item.titleEn : item.titleBn}
                </p>
                <p className="text-[12px] text-muted flex items-center gap-2 flex-wrap">
                  <Badge t={item.type === "VIDEO" ? "acc" : "mute"}>
                    {item.type === "VIDEO"
                      ? x("ভিডিও", "Video")
                      : x("ছবি", "Photo")}
                  </Badge>
                  {item.isPublished ? (
                    <Badge t="ok" icon="Eye">
                      {x("দেখাচ্ছে", "Visible")}
                    </Badge>
                  ) : (
                    <Badge t="mute" icon="EyeOff">
                      {x("লুকানো", "Hidden")}
                    </Badge>
                  )}
                  <span>
                    {new Date(item.createdAt).toLocaleDateString(
                      lang === "bn" ? "bn-BD" : "en-GB",
                      { day: "numeric", month: "short", year: "numeric" },
                    )}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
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
                <Switch
                  on={item.isPublished}
                  onChange={(v) =>
                    patchMutation.mutate({
                      id: item.id,
                      body: { isPublished: v },
                    })
                  }
                />
                <Btn
                  v="ghost"
                  size="sm"
                  icon="Pencil"
                  onClick={() => {
                    setDescLang("bn");
                    setForm(formFrom(item));
                  }}
                />
                <Btn
                  v="ghost"
                  size="sm"
                  icon="Trash2"
                  onClick={() => setDeleteTarget(item)}
                />
              </div>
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
          onChange={setPage}
        />
      </div>

      {form && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setForm(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full sm:w-[640px]">
            <Modal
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
                    <div className="mt-2 w-48 aspect-video rounded overflow-hidden bg-surface2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://i.ytimg.com/vi/${formVideoId}/hqdefault.jpg`}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <p className={`${labelCls} mb-1`}>{x("ছবি", "Photo")}</p>
                  {form.photoUrl && (
                    <div className="mb-2 w-48 rounded overflow-hidden bg-surface2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.photoUrl}
                        alt=""
                        className="w-full h-auto object-cover"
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
                      "ছবির আসল অনুপাত থাকবে, শুধু সাইজ ছোট হয়ে WebP হবে।",
                      "The original ratio is kept; only the size shrinks to WebP.",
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
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full">
            <Modal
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
