// HatBodol — admin Gallery data/actions hook.

"use client";

import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useLang, useT2 } from "@/lib/i18n";
import { optimiseImageFile, youtubeVideoId } from "@/lib/media";
import type { AdminGalleryItem } from "@/lib/gallery";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import { PER_PAGE, type FormState } from "./gallery-shared";

export function useAdminGallery() {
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

  const { data, isLoading: loading } = useQuery({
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
    // Visible toggle is optimistic: flip the cached row at once,
    // no refetch flash; roll back on error. Move still refetches.
    onMutate: async (args) => {
      if (typeof args.body.isPublished !== "boolean") return undefined;
      const key = ["admin", "gallery", page];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<{
        items: AdminGalleryItem[];
        total: number;
        totalPages: number;
      }>(key);
      if (prev) {
        queryClient.setQueryData(key, {
          ...prev,
          items: prev.items.map((it) =>
            it.id === args.id
              ? { ...it, isPublished: args.body.isPublished as boolean }
              : it,
          ),
        });
      }
      return { prev, key };
    },
    onSuccess: (_d, args) => {
      if (typeof args.body.isPublished === "boolean") {
        void queryClient.invalidateQueries({ queryKey: ["gallery"] });
      } else {
        invalidate();
      }
    },
    onError: (_e, _args, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(ctx.key, ctx.prev);
      toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
    },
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

  return {
    x, lang, page, setPage, form, setForm, descLang, setDescLang,
    uploading, deleteTarget, setDeleteTarget, deleting,
    totpRetry, setTotpRetry, fileRef, items, total, totalPages,
    loading, saveMutation, patchMutation, uploadPhoto, doDelete,
    formVideoId,
  };
}
