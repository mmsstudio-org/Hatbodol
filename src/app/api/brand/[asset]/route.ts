// HatBadal — brand asset endpoint.
// GET /api/brand/logo redirects (307, no-store) to the logo
// configured in Site Settings, or the bundled fallback.
// GET /api/brand/favicon serves the configured favicon padded onto
// a square 512x512 canvas: Google Search only uses square favicons
// (a multiple of 48px), and the configured logo is a wide 512x256
// image, which Google silently ignores. The header logo keeps its
// original shape; only the icon is squared. If the image cannot be
// fetched or processed, fall back to the old redirect so the icon
// never breaks outright.

import sharp from "sharp";
import { getBrandAssetUrl } from "@/lib/brand-assets";

const FAVICON_SIZE = 512;
const MAX_SOURCE_BYTES = 5 * 1024 * 1024;

async function squareFavicon(
  request: Request,
  url: string,
): Promise<Response | null> {
  try {
    const source = new URL(url, request.url);
    const res = await fetch(source, { cache: "no-store" });
    if (!res.ok) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_SOURCE_BYTES) return null;
    const png = await sharp(bytes)
      .resize(FAVICON_SIZE, FAVICON_SIZE, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();
    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ asset: string }> },
) {
  const { asset } = await params;
  if (asset !== "logo" && asset !== "favicon") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const url = await getBrandAssetUrl(asset);
  if (asset === "favicon") {
    const squared = await squareFavicon(request, url);
    if (squared) return squared;
  }
  return new Response(null, {
    status: 307,
    headers: {
      Location: url,
      "Cache-Control": "no-store",
    },
  });
}
