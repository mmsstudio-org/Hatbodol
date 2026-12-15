import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "গ্যালারি · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "গ্যালারি",
    titleEn: "Gallery",
    subtitleBn: "হাতবদলের ছবি আর টিউটোরিয়াল ভিডিও",
  });
}
