import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "নতুন বই · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "নতুন বই",
    titleEn: "New Books",
    subtitleBn: "নতুন বইয়ের ক্যাটালগ, শিক্ষার্থীদের জন্য",
  });
}
