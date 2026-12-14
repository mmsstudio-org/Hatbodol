// HatBodol — post flow, step 1: photos.
// Upload (optimised in the browser first, then POST /api/uploads) or,
// when the admin allows it, a Google Drive share link. Photos are
// optional: with no photo the
// listing shows a generated cover from the book title.

"use client";

import { useState } from "react";
import { num, useLang, useT2 } from "@/lib/i18n";
import { LISTING_URL_LIMIT } from "@/lib/listing-limits";
import { BookCover, Icon, SkeletonBlock } from "@/components/ui";
import { driveDirectUrl } from "@/lib/media";
import FramedImage, { ImageFrame } from "@/components/FramedImage";

export interface PostPhoto {
  url: string;
  source: "upload" | "drive";
  storageKey?: string;
  providerId?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
}

export default function PhotoStep({
  photos,
  onPhotos,
  uploading,
  setUploading,
  uploadError,
  setUploadError,
  driveEnabled = true,
  driveLoading = false,
}: {
  photos: PostPhoto[];
  onPhotos: (p: PostPhoto[]) => void;
  uploading: boolean;
  setUploading: (b: boolean) => void;
  uploadError: string | null;
  setUploadError: (s: string | null) => void;
  driveEnabled?: boolean;
  driveLoading?: boolean;
}) {
  const x = useT2();
  const lang = useLang();
  const [driveLink, setDriveLink] = useState("");

  const addFile = (file: File | undefined) => {
    if (!file) return;
    if (photos.length >= 4) {
      setUploadError(x("সর্বোচ্চ ৪টি ছবি", "Maximum 4 photos"));
      return;
    }
    setUploading(true);
    setUploadError(null);
    import("@/lib/media")
      .then((m) => m.optimiseImageFile(file))
      .then((optimised) => {
        const form = new FormData();
        form.append("file", optimised);
        form.append("kind", "listing");
        return fetch("/api/uploads", { method: "POST", body: form });
      })
      .then((res) =>
        res.json().then((d) => ({ ok: res.ok, data: d as { url?: string; storageKey?: string; providerId?: string; sizeBytes?: number; width?: number; height?: number; error?: string } })),
      )
      .then(({ ok, data }) => {
        setUploading(false);
        if (!ok || !data.url) {
          setUploadError(
            data.error ?? x("ছবি আপলোড হয়নি", "Photo upload failed"),
          );
          return;
        }
        onPhotos([
          ...photos,
          {
            url: data.url,
            source: "upload",
            storageKey: data.storageKey,
            providerId: data.providerId,
            sizeBytes: data.sizeBytes,
            width: data.width,
            height: data.height,
          },
        ]);
      })
      .catch(() => {
        setUploading(false);
        setUploadError(x("ছবি আপলোড হয়নি", "Photo upload failed"));
      });
  };

  const addDrive = () => {
    const direct = driveDirectUrl(driveLink);
    if (!direct) {
      setUploadError(x("সঠিক Google Drive লিংক দিন", "Enter a valid Google Drive link"));
      return;
    }
    if (photos.length >= 4) {
      setUploadError(x("সর্বোচ্চ ৪টি ছবি", "Maximum 4 photos"));
      return;
    }
    setUploadError(null);
    onPhotos([...photos, { url: direct, source: "drive" }]);
    setDriveLink("");
  };

  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("বইয়ের ছবি", "Photos")}
      </h2>
      <div className="grid grid-cols-4 gap-2">
        {photos.map((p, i) => (
          <div
            key={p.url}
            className="aspect-video rounded-lg overflow-hidden relative border border-line"
          >
            <FramedImage src={p.url} alt="" sizes="160px" hoverZoom />
            {i === 0 && (
              <span className="absolute bottom-0 inset-x-0 text-[10px] bg-accent text-accent-c text-center">
                {x("কভার", "Cover")}
              </span>
            )}
            <button
              type="button"
              aria-label={x("সরান", "Remove")}
              onClick={() => onPhotos(photos.filter((_, j) => j !== i))}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-ink/70 text-bg grid place-items-center cursor-pointer"
            >
              <Icon n="X" s={14} />
            </button>
          </div>
        ))}
        {photos.length < 4 && (
          <label
            className={`aspect-video rounded-lg overflow-hidden relative border border-dashed border-muted grid place-items-center text-muted cursor-pointer ${
              uploading ? "opacity-50" : ""
            }`}
          >
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                addFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <span className="grid justify-items-center gap-1 text-accent">
              <Icon n="ImagePlus" s={28} />
              <span className="text-[12px] font-medium text-ink">
                {uploading ? x("আপলোড হচ্ছে", "Uploading") : x("যোগ করুন", "Add")}
              </span>
            </span>
          </label>
        )}
      </div>
      <p className="text-[13px] text-muted">
        {x(
          "প্রথম ছবিটি কভার হবে। কভার, ভেতরের পাতা ও পেছন তুলুন। ছবি না দিলেও চলবে, শিরোনাম থেকে কভার বানানো হবে।",
          "The first photo is the cover. Add front, inside and back. No photo is fine too, a cover is generated from the title.",
        )}
      </p>

      {driveLoading ? (
        <div
          className="grid gap-2"
          aria-busy="true"
          aria-label={x("ছবি যোগ করার অপশন লোড হচ্ছে", "Loading photo options")}
        >
          <SkeletonBlock className="h-4 w-44" />
          <div className="flex gap-2" aria-hidden>
            <SkeletonBlock className="h-11 flex-1 rounded-lg" />
            <SkeletonBlock className="h-11 w-24 rounded-md" />
          </div>
          <SkeletonBlock className="h-3.5 w-3/4" />
        </div>
      ) : driveEnabled && (
      <div>
        <div className="text-[13px] font-medium mb-1">
          {x("অথবা Google Drive লিংক", "Or a Google Drive link")} · {num(driveLink.length, lang)}/{num(LISTING_URL_LIMIT, lang)}
        </div>
        <div className="flex gap-2">
          <input
            value={driveLink}
            maxLength={LISTING_URL_LIMIT}
            onChange={(e) => setDriveLink(e.target.value)}
            placeholder="https://drive.google.com/file/d/..."
            className="flex-1 min-w-0 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          <button
            type="button"
            onClick={addDrive}
            className="h-11 px-4 rounded-[6px] border border-line font-semibold cursor-pointer"
          >
            {x("যোগ করুন", "Add")}
          </button>
        </div>
        <p className="text-[12px] text-muted mt-1">
          {x(
            "Drive ছবি সাইটে অপটিমাইজ করে দেখানো হবে। ছবিটি Drive-এ public করে রাখুন।",
            "Drive photos are optimised when shown on the site. Keep the file public in Drive.",
          )}
        </p>
      </div>
      )}

      {photos.length === 0 && (
        <div className="flex gap-3 items-center bg-surface2 rounded-lg p-3">
          <div className="w-16 shrink-0">
            <ImageFrame className="rounded">
              <BookCover title={x("বইয়ের কভার", "Book cover")} small />
            </ImageFrame>
          </div>
          <p className="text-[13px] text-muted">
            {x(
              "ছবি না দিলে শিরোনাম থেকে এমন কভার বানানো হবে।",
              "Without a photo, a cover like this is generated from the title.",
            )}
          </p>
        </div>
      )}

      {uploadError && <p className="text-[13px] text-bad">{uploadError}</p>}
    </>
  );
}
