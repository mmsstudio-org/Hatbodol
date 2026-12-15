import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "মেস সিট · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "মেস সিট",
    titleEn: "Mess Seats",
    subtitleBn: "ছাত্র মেসে সিট খুঁজুন বা ছাড়ুন, নিরাপদে",
  });
}
