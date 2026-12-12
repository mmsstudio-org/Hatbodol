// HatBodol — home Hall of Fame section (13 Dec 2026).
// Six published items in two rows (desktop 3 cols x 2 rows),
// server-driven like the other home sections. The section renders
// only when at least one published item exists, so the home page
// never shows an empty box. "আরো দেখুন" routes to /hall-of-fame.

"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import type { HallOfFameCard as HallOfFameCardData } from "@/lib/hall-of-fame";
import { SectionHead } from "./LandingParts";
import {
  HallOfFameCard,
  HallOfFameViewer,
} from "../hall-of-fame/_components/HallOfFameCard";

export default function LandingHallOfFame() {
  const x = useT2();
  const [open, setOpen] = useState<HallOfFameCardData | null>(null);

  const { data } = useQuery({
    queryKey: ["hall-of-fame", "home"],
    queryFn: () =>
      apiGet<{ items: HallOfFameCardData[]; total: number }>(
        "/api/hall-of-fame?perPage=6&sort=manual",
      ),
  });
  const items = data?.items ?? [];
  if (items.length === 0) return null;

  return (
    <section className="container py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionHead
          eyebrow={x("হল অব ফেম", "Hall of Fame")}
          title={x("আমাদের অর্জন ও মুহূর্ত", "Our awards and moments")}
          sub={x(
            "পুরস্কার, ছবি আর ভিডিওতে হাতবদলের গল্প",
            "The HatBodol story in awards, photos and videos",
          )}
        />
        <Link
          href="/hall-of-fame"
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
        >
          {x("আরো দেখুন", "See more")}
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <HallOfFameCard key={item.id} item={item} onOpen={setOpen} />
        ))}
      </div>

      {open && (
        <HallOfFameViewer item={open} onClose={() => setOpen(null)} />
      )}
    </section>
  );
}
