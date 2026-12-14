import type { Metadata } from "next";
import ModuleGate from "@/components/site/ModuleGate";
import TutorsClient from "./_components/TutorsClient";

export const metadata: Metadata = {
  title: "টিউটর খুঁজুন · Find a Tutor · হাতবদল",
  description:
    "বিষয়, ক্লাস আর এলাকা অনুযায়ী যাচাইকৃত টিউটর খুঁজুন। Find verified tutors by subject, class and area across Bangladesh.",
  alternates: { canonical: "/tutors" },
  openGraph: {
    title: "টিউটর খুঁজুন · Find a Tutor · হাতবদল",
    description:
      "বিষয়, ক্লাস আর এলাকা অনুযায়ী যাচাইকৃত টিউটর খুঁজুন। Find verified tutors by subject, class and area.",
    url: "/tutors",
    type: "website",
  },
};

export default function TutorsPage() {
  return (
    <ModuleGate moduleKey="tutors">
      <TutorsClient />
    </ModuleGate>
  );
}
