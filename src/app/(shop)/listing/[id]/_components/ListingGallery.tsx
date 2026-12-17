// HatBadal — listing gallery. Uploaded photos win; with no photos
// a plain "no photo" panel is shown (never a generated product cover,
// which would look like a real item photo). Every frame here is 16:9
// and shows the FULL image uncropped (shared FramedImage:
// object-contain over a blurred backdrop; the lightbox shows the
// full image with zoom/pan).
// Click or tap opens a lightbox: zoom in/out buttons, mouse wheel,
// pinch, drag to pan while zoomed, prev/next, thumbnails, Esc and
// a close button. Module detail pages share this gallery through
// ListingDetail, and Drive images render the same way.

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, P } from "@/components/ui";
import { useT2 } from "@/lib/i18n";
import FramedImage, { ImageFrame } from "@/components/FramedImage";
import { useDrawerMount } from "@/components/ui/use-overlay";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

/** Shown when a listing has no photo. Deliberately plain: it says
 *  there is no photo rather than drawing an item that does not exist. */
function NoPhoto() {
  const x = useT2();
  return (
    <span className="absolute inset-0 grid place-items-center text-muted">
      <span className="grid justify-items-center gap-2 text-center">
        <Icon n="ImageOff" s={36} />
        <span className="text-[14px] font-medium">
          {x("ছবি নেই", "No photo yet")}
        </span>
      </span>
    </span>
  );
}

export default function ListingGallery({
  title,
  images,
  slide,
  setSlide,
  fav,
  onToggleFav,
  description,
}: {
  title: string;
  author: string;
  module?: string;
  images: { url: string; source: string }[];
  slide: number;
  setSlide: (i: number) => void;
  fav: boolean;
  onToggleFav: () => void;
  description: string;
}) {
  const x = useT2();
  const count = Math.max(1, images.length);
  const current = Math.min(slide, count - 1);
  const [lightbox, setLightbox] = useState(false);
  // Fade in AND out: stays mounted during exit.
  const { mounted: lightboxMounted, visible: lightboxVisible } =
    useDrawerMount(lightbox, () => setLightbox(false));
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ dist: number; scale: number } | null>(null);
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const goTo = useCallback(
    (i: number) => {
      setSlide((i + count) % count);
      resetZoom();
    },
    [count, setSlide, resetZoom],
  );

  const zoomBy = useCallback((factor: number) => {
    setScale((s) => {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, s * factor));
      if (next === MIN_SCALE) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goTo(current + 1);
      if (e.key === "ArrowLeft") goTo(current - 1);
      if (e.key === "+" || e.key === "=") zoomBy(1.25);
      if (e.key === "-") zoomBy(0.8);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox, current, goTo, zoomBy]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale };
      dragStart.current = null;
    } else if (scale > 1) {
      dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const next = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, (pinchStart.current.scale * dist) / pinchStart.current.dist),
      );
      setScale(next);
      if (next === MIN_SCALE) setOffset({ x: 0, y: 0 });
      return;
    }
    if (dragStart.current && scale > 1) {
      setOffset({
        x: dragStart.current.ox + (e.clientX - dragStart.current.x),
        y: dragStart.current.oy + (e.clientY - dragStart.current.y),
      });
    }
  };

  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) dragStart.current = null;
  };

  const ctrlBtn =
    "inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div className="grid gap-3 lg:sticky lg:top-24">
      <div className="relative aspect-video rounded-lg overflow-hidden border border-line bg-surface2">
        <button
          type="button"
          aria-label={x("বড় করে দেখুন", "View larger")}
          onClick={() => {
            resetZoom();
            setLightbox(true);
          }}
          className="absolute inset-0 w-full h-full cursor-zoom-in"
        >
          {images.length > 0 ? (
            <FramedImage
              src={images[current].url}
              alt={title}
              sizes="(max-width: 1024px) 100vw, 800px"
            />
          ) : (
            <ImageFrame>
              <NoPhoto />
            </ImageFrame>
          )}
        </button>
        <span className="absolute bottom-3 left-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-black/80 text-white px-2.5 text-[12px] pointer-events-none">
          <Icon n="Maximize2" s={13} />
          {x("বড় করে দেখুন", "Tap to zoom")}
        </span>
        <button
          type="button"
          aria-pressed={fav}
          aria-label={
            fav
              ? x("পছন্দ থেকে সরান", "Remove from favourites")
              : x("পছন্দে যোগ করুন", "Add to favourites")
          }
          onClick={onToggleFav}
          className="absolute top-3 right-3 w-11 h-11 rounded-full bg-surface/90 border border-line grid place-items-center cursor-pointer"
        >
          <Icon n="Heart" s={18} c={fav ? "fill-bad text-bad" : ""} />
        </button>
        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label={x("আগের ছবি", "Previous photo")}
              onClick={() => goTo(current - 1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/90 border border-line grid place-items-center cursor-pointer"
            >
              <Icon n="ChevronLeft" s={20} />
            </button>
            <button
              type="button"
              aria-label={x("পরের ছবি", "Next photo")}
              onClick={() => goTo(current + 1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/90 border border-line grid place-items-center cursor-pointer"
            >
              <Icon n="ChevronRight" s={20} />
            </button>
          </>
        )}
        <span className="absolute bottom-3 right-3 text-[12px] bg-black text-white px-2 rounded-full pointer-events-none">
          <P v={current + 1} />/<P v={count} />
        </span>
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              aria-label={x(`ছবি ${i + 1}`, `Photo ${i + 1}`)}
              onClick={() => goTo(i)}
              className={`relative aspect-video rounded-lg overflow-hidden border cursor-pointer bg-surface2 ${
                current === i ? "border-accent border-2" : "border-line"
              }`}
            >
              <FramedImage src={img.url} alt="" sizes="200px" hoverZoom />
            </button>
          ))}
        </div>
      )}
      <div className="bg-surface border border-line rounded-lg p-4 hidden lg:block">
        <h3 className="font-semibold mb-1">{x("বিবরণ", "Description")}</h3>
        <p className="text-[15px] text-muted whitespace-pre-line break-words">
          {description.trim()
            ? description
            : x("বিবরণ দেওয়া হয়নি।", "No description was provided.")}
        </p>
      </div>

      {lightboxMounted && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`backdrop-fade fixed inset-0 z-50 bg-black/95 text-white grid grid-rows-[auto_1fr_auto] ${lightboxVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="text-[13px] text-white/80">
              <P v={current + 1} />/<P v={count} />
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={x("ছোট করুন", "Zoom out")}
                disabled={scale <= MIN_SCALE}
                onClick={() => zoomBy(0.8)}
                className={ctrlBtn}
              >
                <Icon n="ZoomOut" s={20} />
              </button>
              <button
                type="button"
                aria-label={x("বড় করুন", "Zoom in")}
                disabled={scale >= MAX_SCALE}
                onClick={() => zoomBy(1.25)}
                className={ctrlBtn}
              >
                <Icon n="ZoomIn" s={20} />
              </button>
              <button
                type="button"
                aria-label={x("বন্ধ করুন", "Close")}
                onClick={() => setLightbox(false)}
                className={ctrlBtn}
              >
                <Icon n="X" s={20} />
              </button>
            </div>
          </div>

          <div
            className="relative overflow-hidden touch-none select-none"
            onWheel={(e) => zoomBy(e.deltaY < 0 ? 1.1 : 0.9)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
            onDoubleClick={() => (scale > 1 ? resetZoom() : setScale(2))}
          >
            <div
              className="absolute inset-0 grid place-items-center"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                cursor: scale > 1 ? "grab" : "zoom-in",
              }}
            >
              {images.length > 0 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={images[current].url}
                  alt={title}
                  draggable={false}
                  className="max-h-full object-contain"
                  style={{ maxWidth: "100%" }}
                />
              ) : (
                <div className="relative aspect-video w-full">
                  <NoPhoto />
                </div>
              )}
            </div>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={x("আগের ছবি", "Previous photo")}
                  onClick={() => goTo(current - 1)}
                  className={`${ctrlBtn} absolute left-3 top-1/2 -translate-y-1/2`}
                >
                  <Icon n="ChevronLeft" s={22} />
                </button>
                <button
                  type="button"
                  aria-label={x("পরের ছবি", "Next photo")}
                  onClick={() => goTo(current + 1)}
                  className={`${ctrlBtn} absolute right-3 top-1/2 -translate-y-1/2`}
                >
                  <Icon n="ChevronRight" s={22} />
                </button>
              </>
            )}
          </div>

          <div className="px-3 py-3 grid gap-2 justify-items-center">
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={img.url}
                    type="button"
                    aria-label={x(`ছবি ${i + 1}`, `Photo ${i + 1}`)}
                    onClick={() => goTo(i)}
                    className={`relative aspect-video w-24 shrink-0 rounded-md overflow-hidden border-2 cursor-pointer ${
                      current === i ? "border-white" : "border-white/30"
                    }`}
                  >
                    <FramedImage src={img.url} alt="" sizes="96px" />
                  </button>
                ))}
              </div>
            )}
            <p className="text-[12px] text-white/60 text-center">
              {x(
                "জুম করতে স্ক্রল, পিঞ্চ বা ডাবল ক্লিক করুন। জুম করা থাকলে টেনে সরান।",
                "Scroll, pinch or double-click to zoom. Drag to pan while zoomed.",
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
