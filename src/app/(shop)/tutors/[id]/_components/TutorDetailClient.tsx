// Public tutor detail: contact public shown, otherwise
// request-access flow; report tutor.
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
  Modal,
  NativeSelect,
  SkeletonDetail,
} from "@/components/ui";
import {
  ContactPhone,
  SalaryLine,
  SubjectChips,
  areaLabel,
  type TutorCardData,
} from "@/components/tutors/tutor-ui";

export default function TutorDetailClient({ id }: { id: string }) {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["tutor", id],
    queryFn: () =>
      apiGet<{ tutor: TutorCardData; isOwner: boolean; contactState: string | null }>(
        `/api/tutors/${id}`,
      ),
    retry: false,
  });
  const [note, setNote] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("tutor_fake");
  const [reportDetails, setReportDetails] = useState("");

  const requestContact = useMutation({
    mutationFn: () =>
      apiSend(`/api/tutors/${id}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      }),
    onSuccess: () => {
      toast.success(x("অনুরোধ পাঠানো হয়েছে", "Request sent"));
      void queryClient.invalidateQueries({ queryKey: ["tutor", id] });
    },
    onError: (e: Error) => {
      if (/Unauthorized/i.test(e.message)) {
        router.push(`/login?next=/tutors/${id}`);
        return;
      }
      toast.error(e.message);
    },
  });

  const report = useMutation({
    mutationFn: () =>
      apiSend("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tutorProfileId: id,
          reason: reportReason,
          details: reportDetails,
        }),
      }),
    onSuccess: () => {
      toast.success(x("রিপোর্ট পাঠানো হয়েছে", "Report sent"));
      setReportOpen(false);
    },
    onError: (e: Error) => {
      if (/Unauthorized/i.test(e.message)) {
        router.push(`/login?next=/tutors/${id}`);
        return;
      }
      toast.error(e.message);
    },
  });

  if (isPending) {
    return (
      <div className="container py-6">
        <SkeletonDetail label={x("টিউটর লোড হচ্ছে", "Loading tutor")} />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="container py-10">
        <Empty
          icon="GraduationCap"
          title={x("টিউটর পাওয়া যায়নি", "Tutor not found")}
          text={x(
            "প্রোফাইলটি এখন সক্রিয় নেই, অথবা লোড হয়নি।",
            "This profile is not active right now, or it did not load.",
          )}
          action={
            <span className="flex gap-3 flex-wrap justify-center">
              <Btn size="sm" v="secondary" onClick={() => void refetch()}>
                {x("আবার চেষ্টা", "Retry")}
              </Btn>
              <Link href="/tutors" className="text-accent font-semibold inline-flex items-center">
                {x("সব টিউটর", "All tutors")}
              </Link>
            </span>
          }
        />
      </div>
    );
  }

  const t = data.tutor;
  return (
    <div className="container py-6 grid gap-5">
      <Link href="/tutors" className="inline-flex items-center gap-1 text-accent font-semibold text-[14px] w-fit">
        <Icon n="ArrowLeft" s={15} />
        {x("সব টিউটর", "All tutors")}
      </Link>
      <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 grid gap-4 min-w-0">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Avatar n={t.name} s={72} img={t.image} />
          <div className="flex-1 min-w-0 grid gap-1">
            <h1 className="font-serif font-bold text-[22px] sm:text-[26px] leading-tight break-words">
              {t.name}
            </h1>
            {t.verified && (
              <span className="inline-flex items-center gap-1 text-accent text-[13.5px] font-semibold">
                <Icon n="BadgeCheck" s={16} />
                {x("যাচাইকৃত টিউটর", "Verified tutor")}
              </span>
            )}
            <span className="font-serif font-bold text-[17px] sm:text-[18px]">
              <SalaryLine min={t.salaryMin} max={t.salaryMax} />
            </span>
          </div>
        </div>
        <dl className="grid gap-2 text-[14px] sm:grid-cols-2">
          {(t.university || t.department) && (
            <div className="flex gap-2 min-w-0">
              <dt className="shrink-0 text-muted">{x("পড়াশোনা", "Study")}</dt>
              <dd className="min-w-0 break-words font-medium">
                {[t.department, t.university].filter(Boolean).join(", ")}
              </dd>
            </div>
          )}
          <div className="flex gap-2 min-w-0">
            <dt className="shrink-0 text-muted">{x("অভিজ্ঞতা", "Experience")}</dt>
            <dd className="font-medium">
              {t.experienceYears > 0
                ? x(`${n(t.experienceYears)} বছর`, `${t.experienceYears} year(s)`)
                : x("নতুন টিউটর", "New tutor")}
            </dd>
          </div>
          <div className="flex gap-2 min-w-0">
            <dt className="shrink-0 text-muted">{x("সময়", "Schedule")}</dt>
            <dd className="font-medium">
              {x(`সপ্তাহে ${n(t.daysPerWeek)} দিন`, `${t.daysPerWeek} day(s)/week`)}
              {" · "}
              {t.isAvailable ? x("এখন নিচ্ছেন", "Available now") : x("এখন নিচ্ছেন না", "Not available")}
            </dd>
          </div>
          {t.phoneVerified && (
            <div className="flex gap-2 min-w-0">
              <dt className="shrink-0 text-muted">{x("ফোন", "Phone")}</dt>
              <dd className="font-medium">{x("যাচাইকৃত", "Verified")}</dd>
            </div>
          )}
          <div className="flex gap-2 min-w-0">
            <dt className="shrink-0 text-muted">{x("ক্লাস", "Classes")}</dt>
            <dd className="min-w-0 break-words font-medium">
              {t.classes.map((c) => tutorClassLabel(c, lang)).join(", ")}
            </dd>
          </div>
          <div className="flex gap-2 min-w-0">
            <dt className="shrink-0 text-muted">{x("এলাকা", "Area")}</dt>
            <dd className="min-w-0 break-words font-medium inline-flex items-start gap-1">
              <Icon n={t.online ? "Monitor" : "MapPin"} s={15} />
              <span className="min-w-0 break-words">
                {t.online
                  ? x("অনলাইনে পড়ান", "Teaches online")
                  : t.areas.map((a) => areaLabel(a, lang, true)).join(" · ")}
              </span>
            </dd>
          </div>
        </dl>
        <SubjectChips subjects={t.subjects} />
        {t.note && (
          <p className="text-[15px] leading-relaxed whitespace-pre-line break-words">{t.note}</p>
        )}
      </section>

      <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 grid gap-3 min-w-0">
        <h2 className="font-bold text-[17px]">{x("যোগাযোগ", "Contact")}</h2>
        {t.contactPhone ? (
          <ContactPhone phone={t.contactPhone} />
        ) : data.contactState === "PENDING" ? (
          <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[14px] text-warn">
            {x(
              "আপনার অনুরোধ পাঠানো হয়েছে। টিউটর গ্রহণ করলে নম্বর এখানে দেখা যাবে।",
              "Your request is sent. The number will appear here once the tutor accepts.",
            )}
          </p>
        ) : data.contactState === "DECLINED" ? (
          <p className="text-[14px] text-muted">
            {x("টিউটর আগের অনুরোধটি গ্রহণ করেননি। আবার অনুরোধ করতে পারেন।", "The tutor declined the previous request. You can request again.")}
          </p>
        ) : null}
        {!t.contactPhone && data.contactState !== "PENDING" && !data.isOwner && (
          <div className="grid gap-3">
            <p className="text-[14px] text-muted">
              {x(
                "নম্বরটি গোপন রাখা হয়েছে। অনুরোধ পাঠান, টিউটর গ্রহণ করলে দুই পক্ষের নম্বরই দেখা যাবে।",
                "The number is hidden. Send a request; once the tutor accepts, both numbers are revealed.",
              )}
            </p>
            <Field label={x("ছোট নোট (ঐচ্ছিক)", "Short note (optional)")}>
              <textarea
                className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={x("যেমন: HSC গণিত, সপ্তাহে ৩ দিন", "e.g. HSC math, 3 days a week")}
              />
            </Field>
            <span>
              <Btn
                st={requestContact.isPending ? "disabled" : "default"}
                onClick={() => requestContact.mutate()}
              >
                {requestContact.isPending
                  ? x("পাঠানো হচ্ছে…", "Sending…")
                  : x("যোগাযোগের অনুরোধ পাঠান", "Request contact")}
              </Btn>
            </span>
          </div>
        )}
        <p className="text-[13px] text-muted">
          {x(
            "কখনোই অগ্রিম টাকা দেবেন না। প্রথমে কথা বলে, সম্ভব হলে সামনে দেখা করে ঠিক করুন।",
            "Never pay in advance. Talk first and meet in a public place when possible.",
          )}
        </p>
        {!data.isOwner && (
          <span>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1 text-bad font-semibold text-[14px] cursor-pointer"
            >
              <Icon n="Flag" s={15} />
              {x("এই টিউটরকে রিপোর্ট করুন", "Report this tutor")}
            </button>
          </span>
        )}
      </section>

      {reportOpen && (
        <Modal
          overlay
          title={x("টিউটর রিপোর্ট", "Report tutor")}
          onClose={() => setReportOpen(false)}
        >
          <div className="grid gap-3">
            <Field label={x("কারণ", "Reason")}>
              <NativeSelect
                value={reportReason}
                onChange={setReportReason}
                options={[
                  { value: "tutor_fake", label: x("ভুয়া প্রোফাইল", "Fake profile") },
                  { value: "tutor_safety", label: x("নিরাপত্তা সমস্যা", "Safety issue") },
                  { value: "tutor_contact_misuse", label: x("যোগাযোগের অপব্যবহার", "Contact misuse") },
                  { value: "other", label: x("অন্যান্য", "Other") },
                ]}
              />
            </Field>
            <Field label={x("বিস্তারিত (ঐচ্ছিক)", "Details (optional)")}>
              <textarea
                className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
                rows={3}
                maxLength={1000}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
              />
            </Field>
            <span className="flex gap-2 flex-wrap">
              <Btn st={report.isPending ? "disabled" : "default"} onClick={() => report.mutate()}>
                {report.isPending ? x("পাঠানো হচ্ছে…", "Sending…") : x("রিপোর্ট পাঠান", "Send report")}
              </Btn>
              <Btn v="secondary" onClick={() => setReportOpen(false)}>
                {x("ক্যানসেল", "Cancel")}
              </Btn>
            </span>
          </div>
        </Modal>
      )}
    </div>
  );
}
