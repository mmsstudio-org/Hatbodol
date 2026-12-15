import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "টিউটর চাই · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "টিউটর চাই",
    titleEn: "Tutor Wanted",
    subtitleBn: "অভিভাবকদের টিউটর চাওয়ার পোস্ট",
  });
}
