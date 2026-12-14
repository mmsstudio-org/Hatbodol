// HatBodol: ads.txt (authorized digital sellers).
// The publisher ID comes from Site Settings, Technical,
// adsense_publisher_id. It is public by design: ads.txt exists so
// anyone can verify the authorized seller. Empty or invalid means
// a comment-only file; a seller line is never invented.

import { connection } from "next/server";
import { TEXT_CONTENT_TYPE, adsTxtBody, textResponse } from "@/lib/seo";
import { getAdsensePublisherId } from "@/lib/seo-server";

export async function GET() {
  await connection();
  const publisherId = await getAdsensePublisherId();
  return textResponse(adsTxtBody(publisherId), TEXT_CONTENT_TYPE);
}
