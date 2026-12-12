import type { Metadata } from "next";

export const metadata: Metadata = { title: "নিরাপত্তা · Safety · হাতবদল" };

import SafetyClient from "./_components/SafetyClient";

export default function SafetyPage() {
  return <SafetyClient />;
}
