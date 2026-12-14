import type { Metadata } from "next";
import ModuleGate from "@/components/site/ModuleGate";
import WantedClient from "./_components/WantedClient";

export const metadata: Metadata = {
  title: "টিউটর চাওয়া পোস্ট · Tutor-Wanted Posts · হাতবদল",
  description:
    "অভিভাবকদের টিউটর চাওয়া পোস্ট। Guardian tutor-wanted posts across Bangladesh.",
  alternates: { canonical: "/tutors/wanted" },
  openGraph: {
    title: "টিউটর চাওয়া পোস্ট · Tutor-Wanted Posts · হাতবদল",
    description: "অভিভাবকদের টিউটর চাওয়া পোস্ট। Guardian tutor-wanted posts.",
    url: "/tutors/wanted",
    type: "website",
  },
};

export default function WantedPage() {
  return (
    <ModuleGate moduleKey="tutors">
      <WantedClient />
    </ModuleGate>
  );
}
