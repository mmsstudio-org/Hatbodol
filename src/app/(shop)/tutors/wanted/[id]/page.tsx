import type { Metadata } from "next";
import { Suspense } from "react";
import db from "@/lib/db";
import { tutorClassLabel, tutorSubjectLabel } from "@/lib/tutors-shared";
import { SkeletonDetail } from "@/components/ui";
import ModuleGate from "@/components/site/ModuleGate";
import WantedDetailClient from "./_components/WantedDetailClient";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  try {
    const row = await db.guardianRequest.findUnique({
      where: { id },
      select: { classLevel: true, subjects: true, note: true, status: true },
    });
    const g = row as {
      classLevel: string;
      subjects: string[];
      note: string;
      status: string;
    } | null;
    if (g && g.status === "APPROVED") {
      const title = `${tutorClassLabel(g.classLevel, "bn")}-এর জন্য টিউটর চাই · হাতবদল`;
      const description =
        g.note ||
        `${g.subjects.map((s) => tutorSubjectLabel(s, "bn")).join(", ")} বিষয়ে টিউটর চাওয়া পোস্ট হাতবদলে দেখুন।`;
      return {
        title,
        description,
        alternates: { canonical: `/tutors/wanted/${id}` },
        openGraph: { title, description, url: `/tutors/wanted/${id}`, type: "website" },
      };
    }
  } catch {
    // Generic title during setup/build; never the raw id.
  }
  return { title: "টিউটর চাওয়া পোস্ট · হাতবদল", robots: { index: false } };
}

export const instant = false;

export default async function WantedDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return (
    <ModuleGate moduleKey="tutors">
      <Suspense
        fallback={
          <div className="container py-6">
            <SkeletonDetail label="Loading post" />
          </div>
        }
      >
        <WantedDetailClient id={id} />
      </Suspense>
    </ModuleGate>
  );
}
