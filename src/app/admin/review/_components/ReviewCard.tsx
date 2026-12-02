"use client";

import { useT2, useLang, num } from "@/lib/i18n";
import { Badge, Banner, Book, Btn, Icon, Verif, type Listing } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export interface QueueItem {
  id: string;
  listingId: string;
  seller: [string, string];
  level: 0 | 1 | 2;
  flag: [string, string];
}

export default function ReviewCard({
  item,
  listing,
  checked,
  onToggle,
  onApprove,
  onEdit,
  onReject,
}: {
  item: QueueItem;
  listing: Listing;
  checked: boolean;
  onToggle: (id: string) => void;
  onApprove: (id: string) => void;
  onEdit: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const x = useT2();
  const lang = useLang();

  return (
    <Card className="grid gap-3">
      <div className="flex gap-3">
        <div className="w-20 h-16 rounded overflow-hidden shrink-0">
          <Book title="" i={listing.i} small />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[15px] line-clamp-1">
            {listing.t}
          </div>
          <div className="text-[13px] text-muted flex items-center gap-2 flex-wrap">
            {x(item.seller[0], item.seller[1])} · ৳
            {lang === "bn" ? num(listing.p, "bn") : listing.p} ·{" "}
            {x(listing.area[0], listing.area[1])}
          </div>
          <div className="flex gap-1.5 mt-1 flex-wrap">
            <Verif lv={item.level} />
            <Badge t={item.level === 2 ? "ok" : "warn"} icon="Flag">
              {x(item.flag[0], item.flag[1])}
            </Badge>
          </div>
        </div>
        <button
          type="button"
          aria-label={x("নির্বাচন", "Select")}
          onClick={() => onToggle(item.id)}
          className={`w-5 h-5 shrink-0 rounded-[4px] border grid place-items-center cursor-pointer ${
            checked
              ? "bg-accent border-accent text-accent-c"
              : "border-muted bg-surface"
          }`}
        >
          {checked && <Icon n="Check" s={14} />}
        </button>
      </div>

      <Banner t={item.level === 2 ? "ok" : "warn"} icon={item.level === 2 ? "CircleCheck" : "TriangleAlert"}>
        {item.level === 2
          ? x(
              "বিশ্বস্ত বিক্রেতা; দ্রুত অনুমোদন করা যায়।",
              "Trusted seller; safe to approve quickly.",
            )
          : x(
              "দাম গড়ের চেয়ে কম। অনুমোদনের আগে যাচাই করুন।",
              "Price is below average. Verify before approving.",
            )}
      </Banner>

      <div className="flex gap-2">
        <Btn
          size="sm"
          icon="Check"
          onClick={() => onApprove(item.id)}
        >
          {x("অনুমোদন", "Approve")}
        </Btn>
        <Btn size="sm" v="secondary" onClick={() => onEdit(item.id)}>
          {x("সম্পাদনা অনুরোধ", "Request edit")}
        </Btn>
        <Btn size="sm" v="danger" onClick={() => onReject(item.id)}>
          {x("প্রত্যাখ্যান", "Reject")}
        </Btn>
      </div>
    </Card>
  );
}
