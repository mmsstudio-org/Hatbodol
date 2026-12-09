// HatBodol — public profile. Anyone can see the user's active
// listings. No email, phone or address is ever shown here.

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT2, useLang } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Icon,
  ListingCard,
  P,
  Pagination,
  Verif,
} from "@/components/ui";
import { cardToL, type ApiListingCard, type ApiUserPublic } from "@/lib/shop";

function levelNum(level: string): 0 | 1 | 2 {
  if (level === "L2") return 2;
  if (level === "L1") return 1;
  return 0;
}

interface PublicProfileResponse {
  user: ApiUserPublic;
  items: ApiListingCard[];
  total: number;
  totalPages: number;
}

export default function PublicProfileClient({ id }: { id: string }) {
  const x = useT2();
  const lang = useLang();
  const [data, setData] = useState<PublicProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [page, setPage] = useState(1);

  // setState only inside the fetch callbacks, guarded by `cancelled`.
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/users/${encodeURIComponent(id)}?page=${page}`)
      .then((res) => {
        if (res.status === 404) throw new Error("not-found");
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        setData(d as PublicProfileResponse);
        setLoading(false);
        setNotFound(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setLoading(false);
        setNotFound((e as Error).message === "not-found");
        setData(null);
      });
    return () => {
      cancelled = true;
    };
  }, [id, page]);

  if (loading) {
    return (
      <div className="container py-4 md:py-6">
        <p className="text-[14px] text-muted py-10 text-center">
          {x("লোড হচ্ছে", "Loading")}
        </p>
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="container mx-auto p-6 text-center grid gap-3 justify-items-center py-24">
        <div className="font-serif font-bold text-[56px] text-accent">
          <P v={404} />
        </div>
        <p className="text-muted">
          {x("ব্যবহারকারীকে পাওয়া যায়নি।", "This user was not found.")}
        </p>
        <Link
          href="/listings"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
        >
          {x("বইয়ের তালিকায় ফিরুন", "Back to listings")}
        </Link>
      </div>
    );
  }

  const u = data.user;
  const display = u.firstName ?? u.name ?? x("ব্যবহারকারী", "User");
  const numBn = (v: number) =>
    lang === "bn"
      ? String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d])
      : String(v);

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-5">
        <div className="bg-surface border border-line rounded-lg p-4 flex items-center gap-4">
          {u.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={u.image}
              alt={display}
              className="w-16 h-16 rounded-full object-cover"
            />
          ) : (
            <Avatar n={display} s={64} />
          )}
          <div className="flex-1 min-w-0">
            <div className="font-serif font-bold text-[20px]">{display}</div>
            <div className="text-[13px] text-muted">
              {u.areaBn ? x(u.areaBn, u.areaEn ?? "") : x("ময়মনসিংহ", "Mymensingh")}
            </div>
            <div className="flex gap-1 mt-1.5 flex-wrap">
              <Verif lv={levelNum(u.verificationLevel)} />
              {u.supporter && (
                <Badge t="warn" icon="Heart">
                  {x("সহায়ক", "Supporter")}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            [x("নিশ্চিত লেনদেন", "Confirmed"), u.confirmedDeals],
            [x("সক্রিয়", "Active"), u.activeListings],
            [x("বিক্রি", "Sold"), u.soldListings],
          ].map(([l, v]) => (
            <div
              key={l as string}
              className="bg-surface border border-line rounded-lg p-4 text-center"
            >
              <div className="font-serif font-bold text-[24px]">
                {numBn(v as number)}
              </div>
              <div className="text-[12px] text-muted">{l as string}</div>
            </div>
          ))}
        </div>

        <div>
          <h2 className="font-semibold mb-3">
            {x("সক্রিয় বিজ্ঞাপন", "Active listings")}
          </h2>
          {data.items.length === 0 ? (
            <div className="border border-dashed border-line rounded-lg p-10 text-center grid gap-2 justify-items-center bg-surface">
              <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
                <Icon n="BookOpen" s={24} />
              </span>
              <div className="font-serif font-bold text-[17px]">
                {x("কোনো সক্রিয় বিজ্ঞাপন নেই", "No active listings")}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {data.items.map((l) => (
                <ListingCard
                  key={l.id}
                  d={cardToL(l)}
                  href={`/listing/${l.slug}`}
                />
              ))}
            </div>
          )}
          <div className="mt-4">
            <Pagination
              page={page}
              totalPages={data.totalPages}
              total={data.total}
              perPage={8}
              onChange={(p) => {
                setLoading(true);
                setPage(p);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
