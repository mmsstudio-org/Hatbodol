// HatBadal — admin Gallery list (loading / empty / cards).

"use client";

import { Badge, Btn, Switch, SkeletonBlock } from "@/components/ui";
import { formatAdminDate } from "@/app/admin/_components/AdminUI";
import GalleryThumb from "@/components/gallery/GalleryThumb";
import { tiptapText } from "@/lib/blog";
import { formFrom } from "./gallery-shared";
import type { useAdminGallery } from "./useAdminGallery";

export default function GalleryList({
  g,
}: {
  g: ReturnType<typeof useAdminGallery>;
}) {
  const {
    x, lang, page, totalPages, items, loading,
    setForm, setDescLang, patchMutation, setDeleteTarget,
  } = g;
  return (
loading ? (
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
          className="flex h-full flex-col gap-3 rounded-lg border border-line bg-surface p-3"
        >
         <div className="grid flex-1 gap-4 sm:grid-cols-[200px_1fr]">
          <button
            type="button"
            onClick={() => {
              setDescLang("bn");
              setForm(formFrom(item));
            }}
            className="block w-full self-start cursor-pointer overflow-hidden rounded-md border border-line text-left"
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
            </div>
         </div>
            <div className="flex flex-nowrap items-center gap-1.5 border-t border-line pt-3">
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
                {x("এডিট", "Edit")}
              </Btn>
              <Btn
                v="danger"
                size="sm"
                icon="Trash2"
                onClick={() => setDeleteTarget(item)}
              >
                {x("ডিলিট", "Delete")}
              </Btn>
            </div>
        </article>
      );
    })}
  </div>
 )
  );
}
