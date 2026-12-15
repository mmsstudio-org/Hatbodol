import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "গৃহস্থালি জিনিস · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "গৃহস্থালি জিনিস",
    titleEn: "Household Items",
    subtitleBn: "মেস বদলের সময়ের দরকারি জিনিস কেনা-বেচা",
  });
}
