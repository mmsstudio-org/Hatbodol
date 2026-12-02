"use client";

import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { cx } from "./base";
import { Book } from "./book";

export function Uploader({ filled = 2 }: { filled?: number }) {
  const x = useT2();
  return (
    <div className="grid grid-cols-4 gap-2">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={cx(
            "aspect-square rounded-lg overflow-hidden relative border",
            i < filled
              ? "border-line"
              : "border-dashed border-muted grid place-items-center text-muted",
          )}
        >
          {i < filled ? (
            <>
              <Book
                title={[x("পদার্থবিজ্ঞান", "Physics"), x("পেছন", "Back"), ""][i] || ""}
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
            <div className="text-center">
              <Icon n="ImagePlus" />
              {i === filled && (
                <div className="text-[10px]">{x("যোগ করুন", "Add")}</div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
