// HatBadal — dedicated favourites page. Real data from
// GET /api/favorites, paginated 8 per page. Sold/hidden listings
// keep their status badge and can be removed with the heart.

"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  Empty,
  LinkBtn,
  ListingCard,
  Pagination,
  SkeletonCardGrid,
} from "@/components/ui";
import { cardToL, type ApiListingCard } from "@/lib/shop";
import { apiGet, isUnauthorized } from "@/lib/api";
import SignInRequired from "@/components/auth/SignInRequired";
import { useSession } from "next-auth/react";

interface FavoritesPage {
  items: ApiListingCard[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}


export default function FavoritesClient() {
  const x = useT2();
  const lang = useLang();
  const [page, setPage] = useState(1);
  const { status: sessionStatus } = useSession();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["favorites", page],
    queryFn: () => apiGet<FavoritesPage>(`/api/favorites?page=${page}`),
    enabled: sessionStatus === "authenticated",
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const signedOut = isUnauthorized(error);

  if (sessionStatus === "unauthenticated" || signedOut) {
    return (
      <div className="container py-10">
        <SignInRequired
          nextPath="/favorites"
          icon="Heart"
          text={[
            "প্রিয় তালিকা দেখতে সাইন ইন করা থাকতে হবে।",
            "You need to be signed in to see your favorites.",
          ]}
        />
      </div>
    );
  }

  return (
    <div className="container py-4 md:py-6">
      <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-1">
        {x("প্রিয় তালিকা", "Favorites")}
        {total > 0 && (
          <span className="text-muted font-semibold text-[18px]">
            {" "}
            ({num(total, lang)})
          </span>
        )}
      </h1>
      <p className="text-[14px] text-muted mb-4">
        {x(
          "হার্ট চাপা বইগুলো এখানে জমা থাকে। বিক্রি হয়ে গেলেও তালিকায় দেখা যাবে, হার্ট চেপে সরানো যাবে।",
          "Books you hearted collect here. Sold ones stay visible with their status and can be removed with the heart.",
        )}
      </p>

      {isPending && sessionStatus === "authenticated" ? (
        <SkeletonCardGrid
          cards={8}
          label={x("প্রিয় তালিকা লোড হচ্ছে", "Loading favorites")}
          className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4"
        />
      ) : isError && signedOut ? (
        <SignInRequired
          nextPath="/favorites"
          icon="Heart"
          text={[
            "প্রিয় তালিকা দেখতে সাইন ইন করা থাকতে হবে।",
            "You need to be signed in to see your favorites.",
          ]}
        />
      ) : isError ? (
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
    </div>
  );
}
