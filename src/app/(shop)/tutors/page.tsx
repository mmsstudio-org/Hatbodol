import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import ModuleGate from "@/components/site/ModuleGate";
import TutorsClient from "./_components/TutorsClient";

export const metadata: Metadata = pageMetadata({
  titleBn: "টিউটর খুঁজুন",
  titleEn: "Find a Tutor",
  description:
    "ময়মনসিংহ ও বাংলাদেশে বিষয়, ক্লাস ও এলাকা অনুযায়ী যাচাইকৃত টিউটর খুঁজুন।",
  path: "/tutors",
  moduleKeywords: ["tutor Mymensingh", "home tutor Mymensingh", "ময়মনসিংহ টিউটর", "প্রাইভেট টিউটর ময়মনসিংহ"],
});

export default function TutorsPage() {
  return (
    <ModuleGate moduleKey="tutors">
      <TutorsClient />
    </ModuleGate>
  );
}
