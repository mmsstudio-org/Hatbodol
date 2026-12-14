// Tutor fee packages inside Site Settings. Live packages are
// table-backed (TutorFeePackage) and edited through the admin
// tutors API, the same editor as /admin/tutors.
"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useT2 } from "@/lib/i18n";
import { apiGet } from "@/lib/api";
import type { TutorFeePackage } from "@/lib/tutors-shared";
import { PackagesEditor } from "@/app/admin/tutors/_components/AdminTutors";

export default function TutorPackagesCard() {
  const x = useT2();
  const { data, isError } = useQuery({
    queryKey: ["admin-tutor-packages"],
    queryFn: () =>
      apiGet<{ items: TutorFeePackage[] }>("/api/admin/tutors/packages"),
    retry: false,
  });
  if (isError) {
    return (
      <p className="text-[14px] text-muted">
        {x(
          "প্যাকেজ সম্পাদনায় টিউটর অ্যাডমিন অনুমতি লাগবে।",
          "Editing packages needs the Tutors admin permission.",
        )}{" "}
        <Link href="/admin/tutors?tab=packages" className="text-accent font-semibold">
          {x("টিউটর অ্যাডমিন", "Tutors admin")}
        </Link>
      </p>
    );
  }
  return <PackagesEditor packages={data?.items ?? []} />;
}
