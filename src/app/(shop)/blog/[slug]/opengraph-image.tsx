import { OG_CONTENT_TYPE, OG_SIZE, blogOgImage } from "@/lib/og-card";

export const alt = "হাতবদল ব্লগ";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OpengraphImage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  return blogOgImage(slug);
}
