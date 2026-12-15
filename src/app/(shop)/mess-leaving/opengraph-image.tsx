import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "মেস ছাড়ছি · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "মেস ছাড়ছি",
    titleEn: "Mess Leaving Bundle",
    subtitleBn: "মেস ছাড়ার সব জিনিস একসাথে এক দামে",
  });
}
