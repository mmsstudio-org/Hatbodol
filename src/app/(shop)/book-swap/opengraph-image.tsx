import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "বই অদলবদল · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "বই অদলবদল",
    titleEn: "Book Swap",
    subtitleBn: "টাকা ছাড়া বইয়ের বদলে বই",
  });
}
