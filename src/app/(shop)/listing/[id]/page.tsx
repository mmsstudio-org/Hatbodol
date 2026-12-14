import type { Metadata } from "next";
import { Suspense, cache } from "react";
import db from "@/lib/db";
import { jsonLdScript, listingJsonLd } from "@/lib/seo";
import { getCanonicalBaseUrl } from "@/lib/seo-server";
import ListingLoader from "./_components/ListingLoader";
import ListingSkeleton from "./_components/ListingSkeleton";

interface ListingSeoRow {
  title: string;
  slug: string;
  status: string;
  price: number;
  description: string;
  condition: string;
  category: { labelEn: string } | null;
  images: { url: string }[];
}

// One database read shared by generateMetadata and the page body
// (JSON-LD). Only public fields are selected: never the seller,
// phone or any other personal data. A database failure returns
// null so metadata and rendering fall back instead of breaking.
const getListingSeo = cache(
  async (id: string): Promise<ListingSeoRow | null> => {
    try {
      const listing = await db.listing.findFirst({
        where: { OR: [{ id }, { slug: id }] },
        select: {
          title: true,
          slug: true,
          status: true,
          price: true,
          description: true,
          condition: true,
          category: { select: { labelEn: true } },
          images: {
            select: { url: true },
            orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }],
            take: 8,
          },
        },
      });
      return listing as ListingSeoRow | null;
    } catch {
      return null;
    }
  },
);

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  const readable = decodeURIComponent(id)
    .replace(/[-_]+/g, " ")
    .trim();
  const listing = await getListingSeo(id);
  // Do not leak a pending/rejected listing title through metadata;
  // only ACTIVE listings are public. Non-active listings also get
  // noindex so a sold or hidden page drops out of search results.
  if (listing && listing.status !== "ACTIVE") {
    return {
      title: "বিজ্ঞাপন · হাতবদল",
      robots: { index: false, follow: false },
    };
  }
  if (listing?.title) {
    const description = listing.description.trim().slice(0, 300);
    const cover = listing.images[0]?.url;
    return {
      title: `${listing.title} · হাতবদল`,
      ...(description ? { description } : {}),
      alternates: { canonical: `/listing/${listing.slug}` },
      openGraph: {
        type: "website",
        title: `${listing.title} · হাতবদল`,
        ...(description ? { description } : {}),
        url: `/listing/${listing.slug}`,
        ...(cover ? { images: [{ url: cover, alt: listing.title }] } : {}),
      },
      twitter: {
        card: "summary_large_image",
        title: `${listing.title} · হাতবদল`,
        ...(description ? { description } : {}),
        ...(cover ? { images: [cover] } : {}),
      },
    };
  }
  // A slug reads like words; a bare cuid must never become the title.
  const looksLikeSlug = /[-_]/.test(id) && readable.length > 0;
  return { title: `${looksLikeSlug ? readable : "বিজ্ঞাপন"} · হাতবদল` };
}

// No generateStaticParams: listing ids come from the database, so the
// page loads its data client-side from /api/listings/[id].
// `instant = false`: this is a dynamic, DB-backed page; it renders on
// every request instead of being prerendered (the shared shell reads
// usePathname, which has no value to prerender for an unknown id).
export const instant = false;

export default async function ListingPage(
  props: PageProps<"/listing/[id]">,
) {
  const { id } = await props.params;
  const listing = await getListingSeo(id);
  // Product/Offer structured data, ACTIVE public listings only.
  // The canonical base resolves through Site Settings here because
  // this page is already dynamic and server-rendered.
  const jsonLd =
    listing && listing.status === "ACTIVE"
      ? listingJsonLd(await getCanonicalBaseUrl(), {
          title: listing.title,
          slug: listing.slug,
          status: listing.status,
          price: listing.price,
          description: listing.description,
          condition: listing.condition,
          categoryEn: listing.category?.labelEn ?? null,
          imageUrls: listing.images.map((image) => image.url),
        })
      : null;
  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
        />
      ) : null}
      <Suspense fallback={<ListingSkeleton />}>
        <ListingLoader params={props.params} />
      </Suspense>
    </>
  );
}
