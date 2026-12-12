import type { Metadata } from "next";

export const metadata: Metadata = { title: "গ্যালারি · Gallery · হাতবদল" };

import GalleryClient from "./_components/GalleryClient";

export default function GalleryPage() {
  return <GalleryClient />;
}
