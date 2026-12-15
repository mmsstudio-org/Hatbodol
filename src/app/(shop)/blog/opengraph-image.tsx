import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "ব্লগ · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "ব্লগ",
    titleEn: "Blog",
    subtitleBn: "পড়াশোনা, পরীক্ষা আর ছাত্রজীবনের গাইড",
  });
}
