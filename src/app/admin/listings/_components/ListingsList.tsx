// HatBodol — admin listings list.

"use client";

import Link from "next/link";
import { formatLocation } from "@/lib/location-display";
import { num } from "@/lib/i18n";
import {
  Badge, Btn, Money, Status, SkeletonList,
} from "@/components/ui";
import {
  Card, openListing, openListingFromCard,
} from "@/app/admin/_components/AdminUI";
import { ListingThumb } from "@/components/ui/BookCover";
import type { useAdminListings } from "./useAdminListings";

export default function ListingsList({
  a,
}: {
  a: ReturnType<typeof useAdminListings>;
}) {
  const {
    x, lang, items, loading, busyId, act,
    setRevertRow, setRejectRow, setRejectReason, setConfirmDelete,
  } = a;
  return (
loading ? (
  <SkeletonList rows={5} avatar label={x("বিজ্ঞাপন লোড হচ্ছে", "Loading listings")} />
) : (
  <div className="grid gap-3">
    {items.map((l) => (
      <Card key={l.id} className="flex gap-3 items-center flex-wrap" onClick={(e) => openListingFromCard(e, l.slug)}>
        <ListingThumb coverUrl={l.coverUrl} module={l.module} title={l.title} author={l.author} />
        <div className="min-w-0 flex-1">
          <Link href={`/listing/${l.slug}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-[15px] truncate hover:underline block">
            {l.title}
          </Link>
          <div className="flex flex-wrap items-center gap-x-1.5 text-[12px] text-muted">
            {l.author && (
              <>
                <span>{l.author}</span>
                <span aria-hidden>·</span>
              </>
            )}
            <span>{formatLocation(l, lang)}</span>
            <span aria-hidden>·</span>
            <span className="tabular-nums"><Money v={l.price} /></span>
            <span aria-hidden>·</span>
            <span>{l.sellerName}</span>
          </div>
          <div className="flex gap-1.5 mt-1">
            {l.reportsCount > 0 && (
              <Badge t="bad">
                {x(`${num(l.reportsCount, lang)} রিপোর্ট`, `${l.reportsCount} reports`)}
              </Badge>
            )}
            {l.status === "SOLD" && l.soldMarkedByBuyer && (
              <Badge t="warn">
                {x("ক্রেতা বিক্রি চিহ্নিত করেছেন", "Buyer marked sold")}
              </Badge>
            )}
            {l.status === "SOLD" && l.soldRevertExpired && (
              <Badge t="mute">
                {x("ফেরানোর সময় শেষ", "Revert window passed")}
              </Badge>
            )}
            {l.proposalsCount > 0 && (
              <Badge t="mute">
                {x(`${num(l.proposalsCount, lang)} প্রস্তাব`, `${l.proposalsCount} proposals`)}
              </Badge>
            )}
          </div>
        </div>
        <Status k={l.status.toLowerCase()} />
        <div
          className="flex gap-2 flex-wrap"
          onClick={(e) => e.stopPropagation()}
        >
          <Btn size="sm" v="secondary" icon="ExternalLink" onClick={() => openListing(l.slug)}>
            {x("Product দেখুন", "View product")}
          </Btn>
          {l.status === "SOLD" ? (
            <Btn size="sm" v="secondary" icon="RotateCcw" st={busyId === l.id || l.soldRevertExpired ? "disabled" : "default"} onClick={() => setRevertRow(l)}>
              {x("বিক্রি ফিরিয়ে Active", "Revert sale")}
            </Btn>
          ) : l.status === "HIDDEN" ? (
            <Btn size="sm" v="secondary" st={busyId === l.id ? "disabled" : "default"} onClick={() => act(l, "unhide")}>
              {x("দেখান", "Unhide")}
            </Btn>
          ) : (
            <Btn size="sm" v="secondary" st={busyId === l.id ? "disabled" : "default"} onClick={() => act(l, "hide")}>
              {x("লুকান", "Hide")}
            </Btn>
          )}
          {l.status === "REVIEW" && (
            <Btn size="sm" v="secondary" onClick={() => { setRejectRow(l); setRejectReason(""); }}>
              {x("প্রত্যাখ্যান", "Reject")}
            </Btn>
          )}
          <Btn size="sm" v="danger" st={busyId === l.id ? "disabled" : "default"} onClick={() => setConfirmDelete(l)}>
            {x("মুছুন", "Delete")}
          </Btn>
        </div>
      </Card>
    ))}
    {items.length === 0 && (
      <Card className="text-center py-10 text-muted">
        {x("কোনো বিজ্ঞাপন পাওয়া যায়নি", "No listings found")}
      </Card>
    )}
  </div>
)
  );
}
