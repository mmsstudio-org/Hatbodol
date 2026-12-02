"use client";

import { useT2 } from "@/lib/i18n";
import { Book, Icon } from "@/components/ui";

export default function PhotoStep({
  photos,
  setPhotos,
}: {
  photos: number;
  setPhotos: (n: number) => void;
}) {
  const x = useT2();
  return (
    <>
      <h2 className="font-serif font-bold text-[20px]">
        {x("বইয়ের ছবি", "Photos")}
      </h2>
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => setPhotos(i < photos ? i : i + 1)}
            className={`aspect-square rounded-lg overflow-hidden relative border cursor-pointer ${
              i < photos
                ? "border-line"
                : "border-dashed border-muted grid place-items-center text-muted"
            }`}
          >
            {i < photos ? (
              <>
                <Book
                  title={[x("পদার্থ", "Physics"), x("পেছন", "Back")][i] || ""}
                  i={i}
                  small
                />
                {i === 0 && (
                  <span className="absolute bottom-0 inset-x-0 text-[10px] bg-accent text-accent-c text-center">
                    {x("কভার", "Cover")}
                  </span>
                )}
              </>
            ) : (
              <span className="grid justify-items-center">
                <Icon n="ImagePlus" />
                <span className="text-[10px]">
                  {x("যোগ করুন", "Add")}
                </span>
              </span>
            )}
          </button>
        ))}
      </div>
      <p className="text-[13px] text-muted">
        {x(
          "প্রথম ছবিটি কভার হবে। কভার, ভেতরের পাতা ও পেছন তুলুন।",
          "The first photo is the cover. Add front, inside and back.",
        )}
      </p>
    </>
  );
}
