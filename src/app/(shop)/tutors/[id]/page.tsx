import type { Metadata } from "next";
import { Suspense } from "react";
import db from "@/lib/db";
import { effectiveDisplayName } from "@/lib/display-name";
import { tutorSubjectLabel } from "@/lib/tutors-shared";
import { SkeletonDetail } from "@/components/ui";
import ModuleGate from "@/components/site/ModuleGate";
import TutorDetailClient from "./_components/TutorDetailClient";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  try {
    const row = await db.tutorProfile.findUnique({
      where: { id },
      select: {
        subjects: true,
        note: true,
        photoUrl: true,
        status: true,
        expiresAt: true,
        user: {
          select: { firstName: true, displayName: true, name: true, image: true },
        },
      },
    });
    const t = row as unknown as {
      subjects: string[];
      note: string;
      photoUrl: string | null;
      status: string;
      expiresAt: Date | null;
      user: {
        firstName: string | null;
        displayName: string | null;
        name: string | null;
        image: string | null;
      };
    } | null;
    const live =
      t?.status === "ACTIVE" &&
      t.expiresAt !== null &&
      t.expiresAt.getTime() > Date.now();
    if (t && live) {
      const name = effectiveDisplayName(t.user) || "Tutor";
      const subjects = t.subjects
        .map((s) => tutorSubjectLabel(s, "bn"))
        .join(", ");
      const title = `${name} · টিউটর · হাতবদল`;
      const description =
        t.note ||
        `${name} (${subjects}) টিউটর প্রোফাইল হাতবদলে দেখুন।`;
      const image = t.photoUrl || t.user.image || "/api/brand/logo";
      return {
        title,
        description,
        alternates: { canonical: `/tutors/${id}` },
        openGraph: {
          title,
          description,
          url: `/tutors/${id}`,
          type: "profile",
          images: [{ url: image, alt: name }],
        },
        twitter: { card: "summary", title, description, images: [image] },
      };
    }
  } catch {
    // Generic title during setup/build; never the raw id.
  }
  return { title: "টিউটর প্রোফাইল · হাতবদল", robots: { index: false } };
}

export const instant = false;

export default async function TutorDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return (
    <ModuleGate moduleKey="tutors">
      <Suspense
        fallback={
          <div className="container py-6">
            <SkeletonDetail label="Loading tutor" />
          </div>
        }
      >
        <TutorDetailClient id={id} />
      </Suspense>
    </ModuleGate>
  );
}
