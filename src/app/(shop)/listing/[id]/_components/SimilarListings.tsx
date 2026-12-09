"use client";

import { ListingCard, type L } from "@/components/ui";
import { useT2 } from "@/lib/i18n";

export default function SimilarListings({ items }: { items: L[] }) {
  const x = useT2();

  return (
    <section className="mt-10">
      <h2 className="font-serif font-bold text-[20px] mb-4">
        {x("একই রকম বই", "Similar books")}
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {items.map((l: L) => (
          <ListingCard key={l.id} d={l} href={`/listing/${l.slug ?? l.id}`} />
        ))}
      </div>
    </section>
  );
}
