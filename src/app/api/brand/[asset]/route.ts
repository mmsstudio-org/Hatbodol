// HatBadal — brand asset redirect.
// GET /api/brand/logo and GET /api/brand/favicon redirect (307,
// no-store) to the logo/favicon configured in Site Settings, or
// to the bundled fallback when nothing is configured. Every logo
// surface and icon metadata entry points here, so one settings
// change updates the whole site.

import { getBrandAssetUrl } from "@/lib/brand-assets";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ asset: string }> },
) {
  const { asset } = await params;
  if (asset !== "logo" && asset !== "favicon") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const url = await getBrandAssetUrl(asset);
  return new Response(null, {
    status: 307,
    headers: {
      Location: url,
      "Cache-Control": "no-store",
    },
  });
}
