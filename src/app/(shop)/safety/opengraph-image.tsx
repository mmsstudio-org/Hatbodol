import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "নিরাপত্তা · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "নিরাপত্তা",
    titleEn: "Safety",
    subtitleBn: "সরাসরি সাক্ষাতে নিরাপদে কেনা-বেচার গাইড",
  });
}
