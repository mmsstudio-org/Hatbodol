// HatBadal — dynamic social share cards (Open Graph / Twitter).
//
// One 1200x630 card design for every public surface: home, listing
// detail, module detail/list, blog article and tutor profile. The
// opengraph-image / twitter-image file conventions in each route
// segment call the builders here, so Facebook, WhatsApp, X and
// Google all render a proper card instead of a bare photo or a
// blank box. Output is JPEG: small enough for WhatsApp previews
// (which drop heavy images) and accepted everywhere.
//
// Rendering is SVG through sharp, not next/og: the ImageResponse
// renderer (Satori) cannot shape Bengali conjuncts and vowel
// signs, which produced dotted-circle glyphs. Librsvg/Pango
// shapes Bangla correctly with the bundled Noto Sans Bengali font (site --font-sans first choice)
// (og-font-data.ts, written to /tmp for fontconfig at runtime).
// The old Google Fonts @font-face embed was ignored by librsvg,
// so on Vercel (no Bengali system font) Bangla rendered as tofu.
//
// Photos are fetched server-side, normalised with sharp (uploads
// are WebP) and inlined. A missing or broken photo falls back to
// a branded panel: the card never fails over a bad image URL.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import db from "@/lib/db";
import { getBrandAssetUrl } from "@/lib/brand-assets";
import { SITE_NAME, SITE_NAME_BN, SITE_TAGLINE_BN } from "@/lib/seo";
import { moduleMetaByEnum } from "@/lib/modules-client-meta";
import { effectiveDisplayName } from "@/lib/display-name";
import { tutorSubjectLabel } from "@/lib/tutors-shared";
import {
  NOTO_SANS_BENGALI_BOLD_B64,
  NOTO_SANS_BENGALI_REGULAR_B64,
} from "@/lib/og-font-data";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/jpeg";

const GREEN = "#1F5A44";
const GREEN_DARK = "#143D2E";
const CREAM = "#FAF7F0";
const INK = "#22302A";
const MUTED = "#5A6B62";
const ORANGE = "#E8833A";
const CHIP_BG = "#E4EFE8";
const FONT = "Noto Sans Bengali, sans-serif";

// Facebook and friends cache share cards aggressively; a day of
// CDN cache with a week of stale-while-revalidate keeps previews
// fast while still picking up edits.
const CACHE_HEADERS = {
  "Content-Type": OG_CONTENT_TYPE,
  "Cache-Control":
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};

// ---------------------------------------------------------------------------
// Font (embedded in the SVG so Pango can shape Bangla)
// ---------------------------------------------------------------------------

let fontReady: Promise<void> | null = null;

/** Write the bundled font to /tmp and point fontconfig at it, once
 *  per process. Must run before the first sharp SVG render so
 *  librsvg/Pango picks the config up. Never throws: on failure the
 *  card still renders with whatever system font exists. */
function ensureOgFont(): Promise<void> {
  fontReady ??= (async () => {
    try {
      const dir = join(tmpdir(), "hatbodol-og-fonts");
      await mkdir(join(dir, "cache"), { recursive: true });
      await Promise.all([
        writeFile(
          join(dir, "NotoSansBengali-Regular.ttf"),
          Buffer.from(NOTO_SANS_BENGALI_REGULAR_B64, "base64"),
        ),
        writeFile(
          join(dir, "NotoSansBengali-Bold.ttf"),
          Buffer.from(NOTO_SANS_BENGALI_BOLD_B64, "base64"),
        ),
        writeFile(
          join(dir, "fonts.conf"),
          `<?xml version="1.0"?><fontconfig><dir>${dir}</dir><cachedir>${join(dir, "cache")}</cachedir></fontconfig>`,
        ),
      ]);
      process.env.FONTCONFIG_FILE = join(dir, "fonts.conf");
    } catch {
      fontReady = null; // retry next request
    }
  })();
  return fontReady;
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

/** Fetch an image and normalise it to a data URI. Returns null
 *  for anything missing, huge or undecodable. */
async function imageDataUri(
  url: string | null | undefined,
  opts: { width: number; keepAlpha?: boolean },
): Promise<string | null> {
  if (!url) return null;
  try {
    let buf: Buffer;
    if (url.startsWith("/")) {
      buf = await readFile(join(process.cwd(), "public", url));
    } else if (/^https?:\/\//i.test(url)) {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        redirect: "follow",
      });
      if (!res.ok) return null;
      const type = res.headers.get("content-type") ?? "";
      if (type && !type.startsWith("image/")) return null;
      buf = Buffer.from(await res.arrayBuffer());
    } else {
      return null;
    }
    if (buf.length === 0 || buf.length > 8 * 1024 * 1024) return null;
    const pipeline = sharp(buf).rotate().resize({
      width: opts.width,
      withoutEnlargement: true,
    });
    const out = opts.keepAlpha
      ? await pipeline.png().toBuffer()
      : await pipeline
          .flatten({ background: CREAM })
          .jpeg({ quality: 82 })
          .toBuffer();
    const mime = opts.keepAlpha ? "image/png" : "image/jpeg";
    return `data:${mime};base64,${out.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Brand logo from Site Settings (bundled fallback), as a data URI. */
async function logoDataUri(): Promise<string | null> {
  try {
    const url = await getBrandAssetUrl("logo");
    return await imageDataUri(url, { width: 480, keepAlpha: true });
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// SVG helpers
// ---------------------------------------------------------------------------

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export function bnNumber(n: number): string {
  return String(Math.round(n)).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

function esc(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function clip(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, " ");
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/** Rough rendered width of a string at a font size. Bengali
 *  glyphs with vowel signs are narrower than their code points,
 *  so combining marks count for almost nothing. */
function textWidth(text: string, fontSize: number): number {
  let w = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x09be && code <= 0x09cd) continue; // vowel signs, virama
    if (ch === " ") w += 0.3;
    else if (code >= 0x0980 && code <= 0x09ff) w += 0.58;
    else if (/[0-9]/.test(ch)) w += 0.55;
    else if (/[A-Z]/.test(ch)) w += 0.62;
    else if (/[a-z]/.test(ch)) w += 0.5;
    else w += 0.38;
  }
  return w * fontSize;
}

/** Word-wrap into at most maxLines lines that fit maxWidth. */
function wrap(
  text: string,
  fontSize: number,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().replace(/\s+/g, " ").split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, fontSize) <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    const joined = lines.join(" ");
    if (joined.length < words.join(" ").length) {
      lines[maxLines - 1] = `${lines[maxLines - 1].replace(/…$/, "")}…`;
    }
  }
  return lines;
}

interface TextOpts {
  x: number;
  y: number;
  size: number;
  weight?: 400 | 700;
  fill: string;
  anchor?: "start" | "middle";
  maxWidth: number;
  maxLines?: number;
  lineHeight?: number;
}

/** Multi-line SVG text; returns markup and the height consumed. */
function textBlock(
  text: string,
  opts: TextOpts,
): { svg: string; height: number } {
  const lines = wrap(text, opts.size, opts.maxWidth, opts.maxLines ?? 3);
  const lh = opts.lineHeight ?? 1.3;
  const tspans = lines
    .map(
      (line, i) =>
        `<tspan x="${opts.x}" dy="${i === 0 ? 0 : opts.size * lh}">${esc(line)}</tspan>`,
    )
    .join("");
  return {
    svg: `<text x="${opts.x}" y="${opts.y}" font-family="${FONT}" font-size="${opts.size}" font-weight="${opts.weight ?? 400}" fill="${opts.fill}" text-anchor="${opts.anchor ?? "start"}">${tspans}</text>`,
    height: lines.length * opts.size * lh,
  };
}

function chip(x: number, y: number, label: string): string {
  const w = Math.min(textWidth(label, 26) + 48, 560);
  return `<rect x="${x}" y="${y}" width="${w}" height="48" rx="24" fill="${CHIP_BG}"/><text x="${x + 24}" y="${y + 34}" font-family="${FONT}" font-size="26" font-weight="700" fill="${GREEN}">${esc(clip(label, 34))}</text>`;
}

function brandRow(logo: string | null, x = 64, y = 56): string {
  const tx = logo ? x + 88 : x;
  return `${
    logo
      ? `<image href="${logo}" x="${x}" y="${y}" width="72" height="72" preserveAspectRatio="xMidYMid meet"/>`
      : ""
  }<text x="${tx}" y="${y + 36}" font-family="${FONT}" font-size="40" font-weight="700" fill="${GREEN}">${esc(`${SITE_NAME_BN} · ${SITE_NAME}`)}</text><text x="${tx}" y="${y + 72}" font-family="${FONT}" font-size="24" fill="${MUTED}">${esc(SITE_TAGLINE_BN)}</text>`;
}

async function render(body: string): Promise<Response> {
  await ensureOgFont();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_SIZE.width}" height="${OG_SIZE.height}" viewBox="0 0 ${OG_SIZE.width} ${OG_SIZE.height}">${body}</svg>`;
  const jpeg = await sharp(Buffer.from(svg))
    .jpeg({ quality: 86 })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: CACHE_HEADERS });
}

/** Cream shell with an optional right-hand photo panel. Content
 *  width shrinks when a photo is present. */
function shell(photo: string | null): { bg: string; contentWidth: number } {
  if (photo) {
    return {
      bg: `<rect width="1200" height="630" fill="${CREAM}"/><image href="${photo}" x="730" y="0" width="470" height="630" preserveAspectRatio="xMidYMid slice"/>`,
      contentWidth: 602,
    };
  }
  return {
    bg: `<rect width="1200" height="630" fill="${CREAM}"/><rect x="1050" width="150" height="630" fill="${GREEN}"/><circle cx="1125" cy="548" r="27" fill="${ORANGE}"/>`,
    contentWidth: 922,
  };
}

// ---------------------------------------------------------------------------
// Card builders
// ---------------------------------------------------------------------------

/** Homepage / site-wide card: settings logo, name and Bangla
 *  tagline on the theme green. No place-name limitation wording:
 *  the service is based in Bangladesh, open to students anywhere. */
export async function homeOgImage(): Promise<Response> {
  const logo = await logoDataUri();
  const logoSvg = logo
    ? `<image href="${logo}" x="480" y="64" width="240" height="210" preserveAspectRatio="xMidYMid meet"/>`
    : `<text x="600" y="210" font-family="${FONT}" font-size="120" font-weight="700" fill="${CREAM}" text-anchor="middle">${esc(SITE_NAME_BN)}</text>`;
  const pill = "কমিশন ছাড়া · সরাসরি সাক্ষাতে";
  const pillW = textWidth(pill, 28) + 68;
  return render(
    `<rect width="1200" height="630" fill="${GREEN_DARK}"/>${logoSvg}` +
      `<text x="600" y="368" font-family="${FONT}" font-size="64" font-weight="700" fill="${CREAM}" text-anchor="middle">${esc(`${SITE_NAME_BN} · ${SITE_NAME}`)}</text>` +
      `<text x="600" y="436" font-family="${FONT}" font-size="40" fill="#CFE3D8" text-anchor="middle">${esc(SITE_TAGLINE_BN)}</text>` +
      `<rect x="${600 - pillW / 2}" y="486" width="${pillW}" height="58" rx="29" fill="${ORANGE}"/><text x="600" y="525" font-family="${FONT}" font-size="28" font-weight="700" fill="#FFFFFF" text-anchor="middle">${esc(pill)}</text>`,
  );
}

/** Generic module / section card. */
export async function genericOgImage(input: {
  titleBn: string;
  titleEn?: string;
  subtitleBn: string;
}): Promise<Response> {
  const logo = await logoDataUri();
  const { bg, contentWidth } = shell(null);
  const title = textBlock(input.titleBn, {
    x: 64,
    y: 300,
    size: 84,
    weight: 700,
    fill: GREEN,
    maxWidth: contentWidth,
    maxLines: 2,
    lineHeight: 1.2,
  });
  let y = 300 + title.height;
  const parts = [bg, brandRow(logo), title.svg];
  if (input.titleEn) {
    parts.push(
      `<text x="64" y="${y + 8}" font-family="${FONT}" font-size="38" fill="${MUTED}">${esc(clip(input.titleEn, 48))}</text>`,
    );
    y += 58;
  }
  const sub = textBlock(input.subtitleBn, {
    x: 64,
    y: y + 44,
    size: 34,
    fill: INK,
    maxWidth: contentWidth,
    maxLines: 2,
    lineHeight: 1.4,
  });
  parts.push(sub.svg);
  parts.push(
    `<text x="64" y="574" font-family="${FONT}" font-size="26" fill="${MUTED}">শিক্ষার্থীদের জন্য · কমিশন ছাড়া</text>`,
  );
  return render(parts.join(""));
}

interface ListingCardRow {
  title: string;
  author: string | null;
  price: number;
  originalPrice: number | null;
  status: string;
  module: string;
  area: {
    nameBn: string;
    parent: { nameBn: string } | null;
  } | null;
  category: { labelBn: string } | null;
  images: { url: string }[];
}

/** Listing card by id or slug. Non-ACTIVE listings get the generic
 *  card so a pending/rejected title never leaks into a preview.
 *  Location shows area + upazila, like the listing cards. */
export async function listingOgImage(id: string): Promise<Response> {
  let listing: ListingCardRow | null = null;
  try {
    listing = (await db.listing.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: {
        title: true,
        author: true,
        price: true,
        originalPrice: true,
        status: true,
        module: true,
        area: {
          select: {
            nameBn: true,
            parent: { select: { nameBn: true } },
          },
        },
        category: { select: { labelBn: true } },
        images: {
          select: { url: true },
          orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }],
          take: 1,
        },
      },
    })) as ListingCardRow | null;
  } catch {
    listing = null;
  }
  if (!listing || listing.status !== "ACTIVE") {
    return genericOgImage({
      titleBn: "লিস্টিং",
      titleEn: "Listing",
      subtitleBn: SITE_TAGLINE_BN,
    });
  }
  const [logo, photo] = await Promise.all([
    logoDataUri(),
    imageDataUri(listing.images[0]?.url, { width: 760 }),
  ]);
  const { bg, contentWidth } = shell(photo);
  const moduleLabel = moduleMetaByEnum(listing.module)?.labelBn ?? "পুরনো বই";
  const priceText = listing.price <= 0 ? "ফ্রি" : `৳${bnNumber(listing.price)}`;
  const location = [listing.area?.nameBn, listing.area?.parent?.nameBn]
    .filter(Boolean)
    .join(", ");
  const meta = [listing.author, listing.category?.labelBn, location]
    .filter(Boolean)
    .join(" · ");
  const title = textBlock(listing.title, {
    x: 64,
    y: 282,
    size: 58,
    weight: 700,
    fill: INK,
    maxWidth: contentWidth,
    maxLines: 3,
    lineHeight: 1.25,
  });
  const parts = [
    bg,
    brandRow(logo),
    chip(64, 176, moduleLabel),
    title.svg,
  ];
  const y = 282 + title.height + 6;
  if (meta) {
    const metaBlock = textBlock(meta, {
      x: 64,
      y,
      size: 31,
      fill: MUTED,
      maxWidth: contentWidth,
      maxLines: 2,
      lineHeight: 1.35,
    });
    parts.push(metaBlock.svg);
  }
  const priceW = textWidth(priceText, 72);
  parts.push(
    `<text x="64" y="574" font-family="${FONT}" font-size="72" font-weight="700" fill="${GREEN}">${esc(priceText)}</text>`,
  );
  if (listing.originalPrice && listing.originalPrice > listing.price) {
    const old = `৳${bnNumber(listing.originalPrice)}`;
    const ox = 64 + priceW + 24;
    parts.push(
      `<text x="${ox}" y="566" font-family="${FONT}" font-size="34" fill="${MUTED}">${esc(old)}</text><line x1="${ox}" y1="554" x2="${ox + textWidth(old, 34)}" y2="554" stroke="${MUTED}" stroke-width="3"/>`,
    );
  }
  return render(parts.join(""));
}

/** Blog article card. Drafts get the generic card. */
export async function blogOgImage(slug: string): Promise<Response> {
  let post: {
    titleBn: string;
    excerpt: string;
    coverImageUrl: string | null;
    category: string;
    status: string;
  } | null = null;
  try {
    post = await db.blogPost.findUnique({
      where: { slug },
      select: {
        titleBn: true,
        excerpt: true,
        coverImageUrl: true,
        category: true,
        status: true,
      },
    });
  } catch {
    post = null;
  }
  if (!post || post.status !== "PUBLISHED") {
    return genericOgImage({
      titleBn: "ব্লগ",
      titleEn: "Blog",
      subtitleBn: "পড়াশোনা, পরীক্ষা আর ছাত্রজীবনের গাইড",
    });
  }
  const [logo, photo] = await Promise.all([
    logoDataUri(),
    imageDataUri(post.coverImageUrl, { width: 760 }),
  ]);
  const { bg, contentWidth } = shell(photo);
  const title = textBlock(post.titleBn, {
    x: 64,
    y: 282,
    size: 54,
    weight: 700,
    fill: INK,
    maxWidth: contentWidth,
    maxLines: 3,
    lineHeight: 1.28,
  });
  const parts = [
    bg,
    brandRow(logo),
    chip(64, 176, post.category || "ব্লগ"),
    title.svg,
  ];
  if (post.excerpt) {
    const excerpt = textBlock(post.excerpt, {
      x: 64,
      y: 282 + title.height + 10,
      size: 29,
      fill: MUTED,
      maxWidth: contentWidth,
      maxLines: 2,
      lineHeight: 1.4,
    });
    parts.push(excerpt.svg);
  }
  parts.push(
    `<text x="64" y="574" font-family="${FONT}" font-size="26" fill="${MUTED}">${esc(`${SITE_NAME_BN} ব্লগ · ${SITE_TAGLINE_BN}`)}</text>`,
  );
  return render(parts.join(""));
}

/** Tutor profile card. Only live (active, unexpired) tutors get a
 *  personal card; everyone else gets the generic one. */
export async function tutorOgImage(id: string): Promise<Response> {
  interface TutorCardRow {
    subjects: string[];
    salaryMin: number;
    salaryMax: number;
    photoUrl: string | null;
    status: string;
    isPublic: boolean;
    expiresAt: Date | null;
    verified: boolean;
    university: string | null;
    user: {
      firstName: string | null;
      displayName: string | null;
      name: string | null;
      image: string | null;
    };
  }
  let row: TutorCardRow | null = null;
  try {
    row = (await db.tutorProfile.findUnique({
      where: { id },
      select: {
        subjects: true,
        salaryMin: true,
        salaryMax: true,
        photoUrl: true,
        status: true,
        isPublic: true,
        expiresAt: true,
        verified: true,
        university: true,
        user: {
          select: {
            firstName: true,
            displayName: true,
            name: true,
            image: true,
          },
        },
      },
    })) as TutorCardRow | null;
  } catch {
    row = null;
  }
  const live =
    row?.status === "ACTIVE" &&
    row.isPublic &&
    row.expiresAt !== null &&
    row.expiresAt.getTime() > Date.now();
  if (!row || !live) {
    return genericOgImage({
      titleBn: "টিউটর",
      titleEn: "Tutors",
      subtitleBn: "যাচাইকৃত ছাত্র টিউটর খুঁজুন আপনার এলাকায় বা অনলাইনে",
    });
  }
  const name = effectiveDisplayName(row.user) || "টিউটর";
  const subjects = row.subjects
    .slice(0, 4)
    .map((s) => tutorSubjectLabel(s, "bn"))
    .join(" · ");
  const [logo, photo] = await Promise.all([
    logoDataUri(),
    imageDataUri(row.photoUrl || row.user.image, { width: 760 }),
  ]);
  const { bg, contentWidth } = shell(photo);
  const salary =
    row.salaryMax > 0
      ? row.salaryMax > row.salaryMin
        ? `৳${bnNumber(row.salaryMin)}–৳${bnNumber(row.salaryMax)} / মাস`
        : `৳${bnNumber(row.salaryMax)} / মাস`
      : row.salaryMin > 0
        ? `৳${bnNumber(row.salaryMin)} / মাস`
        : "";
  const nameBlock = textBlock(name, {
    x: 64,
    y: 292,
    size: 62,
    weight: 700,
    fill: INK,
    maxWidth: contentWidth,
    maxLines: 2,
    lineHeight: 1.2,
  });
  const parts = [
    bg,
    brandRow(logo),
    chip(64, 176, row.verified ? "যাচাইকৃত টিউটর" : "টিউটর"),
    nameBlock.svg,
  ];
  let y = 292 + nameBlock.height + 4;
  if (subjects) {
    const sub = textBlock(subjects, {
      x: 64,
      y,
      size: 35,
      weight: 700,
      fill: GREEN,
      maxWidth: contentWidth,
      maxLines: 2,
      lineHeight: 1.35,
    });
    parts.push(sub.svg);
    y += sub.height + 8;
  }
  if (row.university) {
    parts.push(
      `<text x="64" y="${y}" font-family="${FONT}" font-size="30" fill="${MUTED}">${esc(clip(row.university, 52))}</text>`,
    );
  }
  parts.push(
    salary
      ? `<text x="64" y="574" font-family="${FONT}" font-size="44" font-weight="700" fill="${GREEN}">${esc(salary)}</text>`
      : `<text x="64" y="574" font-family="${FONT}" font-size="26" fill="${MUTED}">${esc(SITE_TAGLINE_BN)}</text>`,
  );
  return render(parts.join(""));
}
