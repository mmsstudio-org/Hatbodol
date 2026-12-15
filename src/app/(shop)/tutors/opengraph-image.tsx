import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "টিউটর · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "টিউটর",
    titleEn: "Tutors",
    subtitleBn: "যাচাইকৃত ছাত্র টিউটর খুঁজুন আপনার এলাকায় বা অনলাইনে",
  });
}
