// HatBodol — one review queue card, real listing data.
// Cover photo wins; without one, the generated book cover shows.

"use client";

import Link from "next/link";
import { useT2, useLang, num } from "@/lib/i18n";
import { Badge, Btn, BookCover, Icon, PhoneVerifiedBadge } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";
import type { QueueItem } from "./AdminReview";

export default function ReviewCard({
  item,
  checked,
  onToggle,
  onApprove,
  onReject,
}: {
  item: QueueItem;
  checked: boolean;
  onToggle: (id: string) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const x = useT2();
  const lang = useLang();

  return (
    <Card className="grid gap-3">
      <div className="flex gap-3">
        <div className="w-20 h-16 rounded overflow-hidden shrink-0">
          {item.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover" />
          ) : (
            <BookCover title={item.title} author={item.author} small />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <Link
            href={`/listing/${item.slug}`}
            target="_blank"
            className="font-semibold text-[15px] line-clamp-1 hover:underline"
          >
            {item.title}
          </Link>
          <div className="text-[13px] text-muted flex items-center gap-x-1.5 flex-wrap">
            <span>{item.sellerName}</span>
            <span aria-hidden>·</span>
            <span className="tabular-nums">৳{num(item.price, lang)}</span>
            <span aria-hidden>·</span>
            <span>{x(item.areaBn, item.areaEn)}</span>
          </div>
          <div className="flex gap-1.5 mt-1 flex-wrap">
            <PhoneVerifiedBadge verified={item.sellerPhoneVerified} showUnverified />
            <Badge t={item.sellerPhoneVerified ? "ok" : "warn"} icon="Flag">
              {item.sellerPhoneVerified
                ? x("বিশ্বস্ত বিক্রেতা", "Trusted seller")
                : x("নতুন বিক্রেতা", "New seller")}
            </Badge>
            {item.reportCount > 0 && (
              <Badge t="bad">
                {x(
                  `${num(item.reportCount, "bn")}টি রিপোর্ট`,
                  `${item.reportCount} reports`,
                )}
              </Badge>
            )}
            {item.resubmitCount > 0 && (
              <Badge t="info" icon="RotateCcw">
                {x(
                  `আবার পাঠানো হয়েছে ${num(item.resubmitCount, "bn")} বার`,
                  `Resubmitted ${item.resubmitCount} time${item.resubmitCount === 1 ? "" : "s"}`,
                )}
              </Badge>
            )}
          </div>
        </div>
        <button
          type="button"
          role="checkbox"
          aria-checked={checked}
          aria-label={x(
            `বাল্ক অনুমোদনের জন্য বাছাই: ${item.title}`,
            `Select for bulk approve: ${item.title}`,
          )}
          onClick={() => onToggle(item.id)}
          className="-m-2 grid h-11 w-11 shrink-0 cursor-pointer place-items-center"
        >
          <span
            className={`grid h-5 w-5 place-items-center rounded-[4px] border ${
              checked
                ? "bg-accent border-accent text-accent-c"
                : "border-muted bg-surface"
            }`}
          >
            {checked && <Icon n="Check" s={14} />}
          </span>
        </button>
      </div>

      <p className="text-[13px] text-muted line-clamp-2">{item.description}</p>

      {item.flagReasons.length > 0 && (
        <div className="text-[13px] bg-surface2 rounded p-2">
          {x("ফ্ল্যাগ", "Flags")}: {item.flagReasons.join(", ")}
        </div>
      )}

      <div className="flex gap-2">
        <Btn size="sm" icon="Check" onClick={() => onApprove(item.id)}>
          {x("অনুমোদন", "Approve")}
        </Btn>
        <Btn size="sm" v="danger" onClick={() => onReject(item.id)}>
          {x("প্রত্যাখ্যান", "Reject")}
        </Btn>
      </div>
    </Card>
  );
}
