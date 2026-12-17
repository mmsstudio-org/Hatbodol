"use client";

// HatBadal — profile favourites list. Real data from
// GET /api/favorites, paginated. Sold/hidden listings keep their
// status badge and can be removed with the heart. Page 1 is seeded
// from the profile response so there is no extra flash.

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { num, useLang, useT2 } from "@/lib/i18n";
import { Empty, LinkBtn, ListingCard, Pagination } from "@/components/ui";
import { cardToL, type ApiListingCard } from "@/lib/shop";

interface FavoritesPage {
  items: ApiListingCard[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

async function fetchFavorites(page: number): Promise<FavoritesPage> {
  const res = await fetch(`/api/favorites?page=${page}`);
  if (!res.ok) throw new Error(`favorites ${res.status}`);
  return (await res.json()) as FavoritesPage;
}

export default function FavoritesSection({
  initialItems,
  initialTotal,
}: {
  initialItems: ApiListingCard[];
  initialTotal: number;
}) {
  const x = useT2();
  const lang = useLang();
  const [page, setPage] = useState(1);
  const { data, isError, refetch } = useQuery({
    queryKey: ["favorites", page],
    queryFn: () => fetchFavorites(page),
    initialData:
      page === 1
        ? {
            items: initialItems,
            total: initialTotal,
            page: 1,
            perPage: 8,
            totalPages: Math.max(1, Math.ceil(initialTotal / 8)),
          }
        : undefined,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? initialTotal;

  return (
    <section aria-labelledby="profile-favorites">
      <h2 id="profile-favorites" className="font-bold text-[18px] mb-3">
        {x("প্রিয় তালিকা", "Favorites")}
        {total > 0 && (
          <span className="text-muted font-semibold">
            {" "}
            ({num(total, lang)})
          </span>
        )}
      </h2>
      {isError ? (
        <Empty
          icon="Heart"
          title={x("প্রিয় তালিকা লোড হয়নি", "Favorites did not load")}
          text={x("আবার চেষ্টা করুন।", "Please try again.")}
          action={
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold cursor-pointer"
            >
              {x("আবার চেষ্টা করুন", "Try again")}
            </button>
          }
        />
      ) : items.length === 0 ? (
        <Empty
          icon="Heart"
          title={x("এখনো কিছু পছন্দ করা হয়নি", "Nothing favorited yet")}
          text={x(
            "পছন্দের বইয়ে হার্ট চাপলে সেগুলো এখানে জমা হবে।",
            "Tap the heart on books you like and they will collect here.",
          )}
          action={
            <LinkBtn href="/listings" icon="BookOpen">
              {x("বই দেখুন", "Browse books")}
            </LinkBtn>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
            {items.map((l) => (
              <ListingCard
                key={l.id}
                d={cardToL(l)}
                fav
                status={l.status !== "active" ? l.status : undefined}
                href={`/listing/${l.slug}`}
              />
            ))}
          </div>
          <div className="mt-4">
            <Pagination
              page={data?.page ?? page}
              totalPages={data?.totalPages ?? 1}
              total={total}
              perPage={data?.perPage ?? 8}
              onChange={setPage}
            />
          </div>
        </>
      )}
    </section>
  );
}
