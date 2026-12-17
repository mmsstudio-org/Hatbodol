"use client";

// HatBadal — the heart button, wired to POST /api/favorites.
// Optimistic: flips at once, rolls back with an error toast when
// the server says no. Guests are sent to login and back. Analytics
// fires only after the server confirms.

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { trackEvent } from "@/lib/analytics";

export interface FavoriteMeta {
  module?: string;
  categoryKey?: string;
  areaSlug?: string;
  price?: number;
}

export function useFavoriteToggle(
  listingId: string,
  initialFav: boolean,
  meta: FavoriteMeta = {},
  onSuccess?: (favorited: boolean) => void,
) {
  const x = useT2();
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();
  // Local override after a tap; otherwise the server payload wins,
  // so reloads and refetches always show the persisted state.
  const [override, setOverride] = useState<boolean | null>(null);
  const fav = override ?? initialFav;
  const setFav = (v: boolean) => setOverride(v);
  const [pending, setPending] = useState(false);
  const metaRef = useRef(meta);
  const successRef = useRef(onSuccess);
  useEffect(() => {
    metaRef.current = meta;
    successRef.current = onSuccess;
  });

  const toggle = async () => {
    if (pending) return;
    if (status !== "loading" && !session?.user) {
      router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
      return;
    }
    const next = !fav;
    setFav(next);
    setPending(true);
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        favorited?: boolean;
        error?: string;
      };
      if (res.status === 401) {
        setFav(!next);
        router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
        return;
      }
      if (!res.ok || typeof data.favorited !== "boolean") {
        throw new Error(data.error || "failed");
      }
      setFav(data.favorited);
      trackEvent(data.favorited ? "add_to_favorite" : "remove_from_favorite", {
        item_id: listingId,
        module: metaRef.current.module ?? "books",
        category: metaRef.current.categoryKey ?? "unknown",
        area_slug: metaRef.current.areaSlug ?? "unknown",
        price: metaRef.current.price,
        currency: "BDT",
      });
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      successRef.current?.(data.favorited);
    } catch {
      setFav(!next);
      toast.error(
        x(
          "পছন্দ সংরক্ষণ হয়নি। আবার চেষ্টা করুন।",
          "Could not save your favourite. Please try again.",
        ),
      );
    } finally {
      setPending(false);
    }
  };

  return { fav, pending, toggle };
}

export default function FavoriteHeart({
  listingId,
  initialFav,
  meta,
  onSuccess,
  className = "absolute top-2 right-2",
  iconSize = 18,
}: {
  listingId: string;
  initialFav: boolean;
  meta?: FavoriteMeta;
  onSuccess?: (favorited: boolean) => void;
  className?: string;
  iconSize?: number;
}) {
  const x = useT2();
  const { fav, pending, toggle } = useFavoriteToggle(
    listingId,
    initialFav,
    meta,
    onSuccess,
  );
  return (
    <button
      type="button"
      aria-pressed={fav}
      aria-label={
        fav
          ? x("পছন্দ থেকে সরান", "Remove from favourites")
          : x("পছন্দে যোগ করুন", "Add to favourites")
      }
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void toggle();
      }}
      className={`${className} w-11 h-11 rounded-full bg-surface/90 border border-line grid place-items-center text-ink cursor-pointer disabled:opacity-60`}
    >
      <Icon n="Heart" s={iconSize} c={fav ? "fill-bad text-bad" : ""} />
    </button>
  );
}
