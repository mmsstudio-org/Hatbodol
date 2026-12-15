import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "সাপোর্ট · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "সাপোর্ট",
    titleEn: "Support",
    subtitleBn: "হাতবদল ফ্রি, স্বেচ্ছা সহায়তায় চলে",
  });
}
