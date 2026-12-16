// HatBodol — admin Gallery form and delete modals.

"use client";

import { Btn, Chip, Modal, Switch } from "@/components/ui";
import GalleryThumb from "@/components/gallery/GalleryThumb";
import RichTextEditor from "@/app/admin/blog/_components/RichTextEditor";
import { inputCls, labelCls } from "./gallery-shared";
import type { useAdminGallery } from "./useAdminGallery";

type Gallery = ReturnType<typeof useAdminGallery>;

export function GalleryFormModal({ g }: { g: Gallery }) {
  const {
    x, form, setForm, descLang, setDescLang, uploading,
    saveMutation, uploadPhoto, fileRef, formVideoId,
  } = g;
  return (
form && (
  <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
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
              {x("ক্যানসেল", "Cancel")}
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

        {/* Inside a modal the editor toolbar sticks to the modal
            body's top, not under the page header. */}
        <div className="[--editor-toolbar-top:0px] [--editor-toolbar-top-lg:0px] [--editor-toolbar-cover:var(--surface)]">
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
 )
  );
}

export function GalleryDeleteModal({ g }: { g: Gallery }) {
  const { x, deleteTarget, setDeleteTarget, deleting, doDelete } = g;
  return (
deleteTarget && (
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
        title={x("আইটেম মুছবেন?", "Delete this item?")}
        foot={
          <>
            <Btn v="ghost" onClick={() => setDeleteTarget(null)}>
              {x("ক্যানসেল", "Cancel")}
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
 )
  );
}
