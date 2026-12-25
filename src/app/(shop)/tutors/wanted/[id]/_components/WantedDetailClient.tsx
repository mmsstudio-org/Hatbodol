// Guardian post detail: apply as tutor, owner sees status,
// reject reason and matching tutors.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { num, useLang, useT2 } from "@/lib/i18n";
import { apiGet, apiSend } from "@/lib/api";
import { tutorClassLabel } from "@/lib/tutors-shared";
import {
  Avatar,
  Btn,
  Empty,
  Field,
  Icon,
  SkeletonDetail,
} from "@/components/ui";
import {
  areaLabel,
  ContactPhone,
  SalaryLine,
  SubjectChips,
  TutorCard,
  TutorStatusBadge,
  type GuardianCardData,
  type TutorCardData,
} from "@/components/tutors/tutor-ui";

export default function WantedDetailClient({ id }: { id: string }) {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["guardian-post", id],
    queryFn: () =>
      apiGet<{
        post: GuardianCardData;
        isOwner: boolean;
        applicationState: string | null;
        matches: TutorCardData[];
      }>(`/api/guardian-requests/${id}`),
    retry: false,
  });
  const [note, setNote] = useState("");
  const apply = useMutation({
    mutationFn: () =>
      apiSend(`/api/guardian-requests/${id}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      }),
    onSuccess: () => {
      toast.success(x("আবেদন পাঠানো হয়েছে", "Application sent"));
      void queryClient.invalidateQueries({ queryKey: ["guardian-post", id] });
    },
    onError: (e: Error) => {
      if (/Unauthorized/i.test(e.message)) {
        router.push(`/login?next=/tutors/wanted/${id}`);
        return;
      }
      toast.error(e.message);
    },
  });

  if (isPending) {
    return (
      <div className="container py-6">
        <SkeletonDetail label={x("পোস্ট লোড হচ্ছে", "Loading post")} />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="container py-10">
        <Empty
          icon="Users"
          title={x("পোস্ট পাওয়া যায়নি", "Post not found")}
          text={x(
            "পোস্টটি এখন প্রকাশিত নেই, অথবা লোড হয়নি।",
            "This post is not public right now, or it did not load.",
          )}
          action={
            <span className="flex gap-3 flex-wrap justify-center">
              <Btn size="sm" v="secondary" onClick={() => void refetch()}>
                {x("আবার চেষ্টা", "Retry")}
              </Btn>
              <Link href="/tutors/wanted" className="text-accent font-semibold inline-flex items-center">
                {x("সব পোস্ট", "All posts")}
              </Link>
            </span>
          }
        />
      </div>
    );
  }
  const p = data.post;
  return (
    <div className="container py-6 grid gap-5">
      <Link href="/tutors/wanted" className="inline-flex items-center gap-1 text-accent font-semibold text-[14px] w-fit">
        <Icon n="ArrowLeft" s={15} />
        {x("সব টিউটর চাওয়া পোস্ট", "All tutor-wanted posts")}
      </Link>
      <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 grid gap-3.5 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar n={p.guardianName} s={44} img={p.guardianImage} />
          <p className="flex-1 min-w-0 text-[14px] leading-snug">
            <span className="font-semibold break-words">{p.guardianName}</span>
            <span className="text-muted whitespace-nowrap">
              {" · "}
              {x(`সপ্তাহে ${n(p.daysPerWeek)} দিন`, `${p.daysPerWeek} day(s)/week`)}
            </span>
          </p>
          {data.isOwner && <TutorStatusBadge status={p.status} />}
        </div>
        <h1 className="font-serif font-bold text-[20px] sm:text-[24px] leading-snug break-words">
          {x(
            `${tutorClassLabel(p.classLevel, lang)}-এর জন্য টিউটর চাই`,
            `Tutor wanted for ${tutorClassLabel(p.classLevel, lang)}`,
          )}
        </h1>
        <p>
          <span className="inline-flex items-center rounded-full bg-accent-s text-accent px-3 py-1.5 font-bold text-[15px]">
            <SalaryLine min={p.salaryMin} max={p.salaryMax} />
          </span>
        </p>
        <SubjectChips subjects={p.subjects} />
        <p className="text-[14px] text-muted flex items-start gap-1.5 min-w-0">
          <span className="mt-0.5 shrink-0 inline-flex">
            <Icon n={p.online ? "Monitor" : "MapPin"} s={15} />
          </span>
          <span className="min-w-0 break-words">
            {p.online
              ? x("অনলাইন", "Online")
              : p.area
                ? areaLabel(p.area, lang, true)
                : x("এলাকা দেওয়া নেই", "No area set")}
          </span>
        </p>
        {p.note && <p className="text-[15px] leading-relaxed">{p.note}</p>}
        {data.isOwner && p.status === "REVIEW" && (
          <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[14px] text-warn">
            {x(
              "পোস্টটি পর্যালোচনায় আছে। অনুমোদনের পর সবার জন্য প্রকাশিত হবে।",
              "This post is in review. It goes public after approval.",
            )}
          </p>
        )}
        {data.isOwner && p.status === "REJECTED" && (
          <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[14px] text-bad">
            {x("প্রত্যাখ্যানের কারণ: ", "Rejection reason: ")}
            {p.reviewNote || x("কারণ দেওয়া হয়নি", "No reason given")}
            {" · "}
            <Link href="/profile/guardian" className="font-semibold underline">
              {x("ঠিক করে আবার পাঠান", "Fix and resubmit")}
            </Link>
          </p>
        )}
      </section>

      {!data.isOwner && (
        <section className="bg-surface border border-line rounded-lg p-5 grid gap-3">
          <h2 className="font-bold text-[17px]">{x("টিউটর হিসেবে আবেদন", "Apply as a tutor")}</h2>
          {p.guardianPhone ? (
            <ContactPhone phone={p.guardianPhone} />
          ) : data.applicationState === "PENDING" ? (
            <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[14px] text-warn">
              {x(
                "আপনার আবেদন পাঠানো হয়েছে। অভিভাবক গ্রহণ করলে নম্বর এখানে দেখা যাবে।",
                "Your application is sent. The number will appear here once the guardian accepts.",
              )}
            </p>
          ) : (
            <div className="grid gap-3">
              <Field label={x("ছোট নোট (ঐচ্ছিক)", "Short note (optional)")}>
                <textarea
                  className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
                  rows={2}
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={x("যেমন: এই বিষয়ে ৩ বছরের অভিজ্ঞতা", "e.g. 3 years teaching this subject")}
                />
              </Field>
              <span>
                <Btn st={apply.isPending ? "disabled" : "default"} onClick={() => apply.mutate()}>
                  {apply.isPending ? x("পাঠানো হচ্ছে…", "Sending…") : x("আবেদন করুন", "Apply")}
                </Btn>
              </span>
              <p className="text-[13px] text-muted">
                {x(
                  "আবেদন করতে সক্রিয় টিউটর প্রোফাইল লাগবে।",
                  "An active tutor profile is required to apply.",
                )}{" "}
                <Link href="/profile/tutor" className="text-accent font-semibold">
                  {x("আমার টিউটর প্রোফাইল", "My tutor profile")}
                </Link>
              </p>
            </div>
          )}
        </section>
      )}

      {data.isOwner && data.matches.length > 0 && (
        <section className="grid gap-3">
          <h2 className="font-serif font-bold text-[20px]">
            {x("মিলে যাওয়া টিউটর", "Matching tutors")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.matches.map((t) => (
              <TutorCard key={t.id} tutor={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
