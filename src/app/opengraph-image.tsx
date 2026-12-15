import { OG_CONTENT_TYPE, OG_SIZE, homeOgImage } from "@/lib/og-card";

export const alt = "হাতবদল · HatBodol — বই, টিউটর আর পড়াশোনার সব দরকার এক জায়গায়";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

// Homepage / site-wide share card. Reads the settings logo at
// request time (CDN-cached via the card headers), so changing the
// logo in Site Settings updates the preview without a redeploy.
export default function OpengraphImage() {
  return homeOgImage();
}
