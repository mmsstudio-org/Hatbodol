import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "নিরাপত্তা",
  titleEn: "Safety",
  description:
    "পুরনো বই কেনা-বেচায় নিরাপদ থাকুন: সাক্ষাতে দেখুন, আগে টাকা দেবেন না, সরাসরি লেনদেন করুন।",
  path: "/safety",
  moduleKeywords: ["safe book buying Bangladesh", "বই কেনায় নিরাপত্তা"],
});

import SafetyClient from "./_components/SafetyClient";

export default function SafetyPage() {
  return <SafetyClient />;
}
