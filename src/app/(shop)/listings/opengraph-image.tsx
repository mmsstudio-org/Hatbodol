import { OG_CONTENT_TYPE, OG_SIZE, genericOgImage } from "@/lib/og-card";

export const alt = "পুরনো বই · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return genericOgImage({
    titleBn: "পুরনো বই",
    titleEn: "Used Books",
    subtitleBn: "শিক্ষার্থীদের পুরনো বই কেনা-বেচা, সরাসরি সাক্ষাতে",
  });
}
