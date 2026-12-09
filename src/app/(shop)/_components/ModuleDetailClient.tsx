// HatBodol — shared detail page for a Phase 4 future module.
// Fetches GET /api/listings/[id] once for the module-specific
// banner (gender tag, wanted book, bundle items, free notice, home
// visit rules), then renders the shared ListingDetail, which owns
// the gallery, seller card, proposals and the reserve flow. If the
// listing belongs to another module, this shows "not found" so a
// module route never shows another module's listing. The page
// itself stays behind a ModuleGate.

"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Banner, Chip, Icon } from "@/components/ui";
import type { ApiListingDetail } from "@/lib/shop";
import ListingDetail from "@/app/(shop)/listing/[id]/_components/ListingDetail";
import { moduleMetaByKey } from "@/lib/modules-client-meta";

export default function ModuleDetailClient({
  moduleKey,
  id,
}: {
  moduleKey: string;
  id: string;
}) {
  const x = useT2();
  const [detail, setDetail] = useState<ApiListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/listings/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!res.ok) throw new Error("not-found");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const listing = (d as { listing: ApiListingDetail }).listing;
        const meta = moduleMetaByKey(moduleKey);
        if (!meta || listing.module !== meta.enumValue) {
          setNotFound(true);
          setDetail(null);
        } else {
          setDetail(listing);
        }
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setNotFound(true);
        setDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [id, moduleKey]);

  if (loading) {
    return (
      <div className="container py-10">
        <p className="text-[14px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>
      </div>
    );
  }

  if (notFound || !detail) {
    return (
      <div className="container py-10">
        <div className="border border-dashed border-line rounded-lg p-8 text-center grid gap-2 justify-items-center bg-surface">
          <Icon n="SearchX" s={24} c="text-muted" />
          <div className="font-serif font-bold text-[17px]">
            {x("বিজ্ঞাপনটি পাওয়া যায়নি", "Listing not found")}
          </div>
          <p className="text-[14px] text-muted">
            {x("হয়তো এটি সরিয়ে নেওয়া হয়েছে।", "It may have been removed.")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Module-specific facts, above the shared detail. */}
      <div className="container pt-4 md:pt-6 grid gap-3">
        {moduleKey === "mess_seats" && detail.gender && (
          <div className="flex gap-1.5 flex-wrap">
            <Chip on>
              {detail.gender === "MALE"
                ? x("ছেলেদের মেস", "Boys mess")
                : x("মেয়েদের মেস", "Girls mess")}
            </Chip>
          </div>
        )}
        {moduleKey === "mess_seats" && (
          <Banner t="info" icon="ShieldCheck">
            {x(
              "বাসা দেখতে যাওয়ার আগে ফোন ভেরিফায়েড (L1) হতে হবে। মালিক গ্রহণ না করা পর্যন্ত সঠিক ঠিকানা দেখানো হয় না। আগাম কোনো টাকা দেবেন না।",
              "Phone verification (L1) is required before a home visit. The exact address stays hidden until the owner accepts. Never pay in advance.",
            )}
          </Banner>
        )}
        {moduleKey === "giveaway" && (
          <Banner t="ok" icon="Gift">
            {x(
              "এটি সম্পূর্ণ ফ্রি। দাম ০ টাকা। অনুরোধ পাঠান, মালিক গ্রহণ করলে যোগাযোগের তথ্য পাবেন।",
              "This is completely free. Price is 0. Send a request; if the owner accepts, you get the contact details.",
            )}
          </Banner>
        )}
        {moduleKey === "book_swap" && detail.swapWanted && (
          <Banner t="info" icon="ArrowLeftRight">
            {x("বিনিময়ে চাই: ", "Wanted in exchange: ")}
            <b>{detail.swapWanted}</b>
          </Banner>
        )}
        {moduleKey === "mess_leaving_bundle" && detail.bundleItems.length > 0 && (
          <div className="rounded-lg bg-surface border border-line p-4">
            <div className="font-serif font-bold text-[16px] mb-2">
              {x("বান্ডেলে যা যা আছে", "What is in the bundle")}
            </div>
            <ul className="grid gap-1 text-[14px]">
              {detail.bundleItems.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Icon n="Check" s={15} c="text-accent" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="text-[13px] text-muted mt-2">
              {x(
                "একটাই দামে পুরো বান্ডেল।",
                "One price for the whole bundle.",
              )}
            </p>
          </div>
        )}
      </div>
      <ListingDetail id={id} />
    </div>
  );
}
