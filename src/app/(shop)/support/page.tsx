import type { Metadata } from "next";

export const metadata: Metadata = { title: "সহায়তা করুন · Support · হাতবদল" };

import SupportClient from "./_components/SupportClient";

export default function SupportPage() {
  return <SupportClient />;
}
