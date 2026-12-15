// HatBodol — one review queue card, real listing data.
// Cover photo wins; without one, the generated book cover shows.

"use client";

import Link from "next/link";
import { formatLocation } from "@/lib/location-display";
import { useT2, useLang, num } from "@/lib/i18n";
import { Badge, Btn, Money, PhoneVerifiedBadge, SellerTrustBadge } from "@/components/ui";
import { ListingThumb } from "@/components/ui/BookCover";
import { Card, openListing, openListingFromCard } from "@/app/admin/_components/AdminUI";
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
    <Card className="grid gap-3" onClick={(e) => openListingFromCard(e, item.slug)}>
      <div className="flex gap-3">
        <ListingThumb coverUrl={item.coverUrl} module={item.module} title={item.title} author={item.author} className="w-20" />
        <div className="flex-1 min-w-0">
          <Link
            href={`/listing/${item.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[15px] line-clamp-1 hover:underline"
          >
            {item.title}
          </Link>
          <div className="text-[13px] text-muted flex items-center gap-x-1.5 flex-wrap">
            <span>{item.sellerName}</span>
            <span aria-hidden>·</span>
            <span className="tabular-nums"><Money v={item.price} /></span>
            <span aria-hidden>·</span>
            <span>{formatLocation(item, lang)}</span>
          </div>
          <div className="flex gap-1.5 mt-1 flex-wrap">
            <PhoneVerifiedBadge verified={item.sellerPhoneVerified} showUnverified />
            <SellerTrustBadge trusted={item.sellerTrusted} />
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
          role="switch"
          aria-checked={checked}
          aria-label={x(
            `বাল্ক অনুমোদনের জন্য বাছাই: ${item.title}`,
            `Select for bulk approve: ${item.title}`,
          )}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(item.id);
          }}
          className="-m-2 grid min-h-11 min-w-11 shrink-0 cursor-pointer place-items-center"
        >
          <span
            className={`flex w-11 h-6 items-center rounded-full p-0.5 transition-colors ${
              checked ? "bg-accent" : "bg-muted/55 ring-1 ring-muted/70"
            }`}
          >
            <span
              className={`block w-5 h-5 shrink-0 rounded-full bg-surface ring-1 ring-ink/30 transition-transform ${
                checked ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </span>
        </button>
      </div>

      <p className="text-[13px] text-muted line-clamp-2">{item.description}</p>

      {item.flagReasons.length > 0 && (
        <div className="text-[13px] bg-surface2 rounded p-2">
          {x("ফ্ল্যাগ", "Flags")}: {item.flagReasons.join(", ")}
        </div>
      )}

      <div
        className="flex gap-2 flex-wrap"
        onClick={(e) => e.stopPropagation()}
      >
        <Btn size="sm" v="secondary" icon="ExternalLink" onClick={() => openListing(item.slug)}>
          {x("Product দেখুন", "View product")}
        </Btn>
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
