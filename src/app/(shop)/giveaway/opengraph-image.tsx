import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "ফ্রি দিচ্ছি · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "ফ্রি দিচ্ছি",
    titleEn: "Giveaway",
    subtitleBn: "ফ্রি বই আর জিনিস, অন্য শিক্ষার্থীর জন্য",
  });
}
