import { OG_CONTENT_TYPE, OG_SIZE, tutorOgImage } from "@/lib/og-card";

export const alt = "টিউটর প্রোফাইল · হাতবদল";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OpengraphImage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return tutorOgImage(id);
}
