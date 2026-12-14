// HatBodol — my tutor profile dashboard: create/edit form,
// verification document upload, fee packages + pay/renew,
// availability, contact requests received, applications sent,
// matching guardian posts. Module-gated by the page wrapper.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { num, useLang, useT2 } from "@/lib/i18n";
import { apiGet, apiSend } from "@/lib/api";
import { driveDirectUrl, optimiseImageFile } from "@/lib/media";
import {
  TUTOR_CLASSES,
  TUTOR_SUBJECTS,
  daysLeft,
  tutorClassLabel,
  tutorSubjectLabel,
  type TutorFeePackage,
} from "@/lib/tutors-shared";
import {
  Avatar,
  Btn,
  Chip,
  Empty,
  Field,
  Icon,
  Money,
  NativeSelect,
  SkeletonList,
  Switch,
} from "@/components/ui";
import {
  ContactPhone,
  GuardianCard,
  TutorStatusBadge,
  type GuardianCardData,
  type TutorCardData,
} from "@/components/tutors/tutor-ui";

interface Dashboard {
  profile:
    | (TutorCardData & {
        verificationSubmittedAt: string | null;
        verificationRejectReason: string | null;
        rejectReason: string | null;
        suspendedReason: string | null;
        hasVerificationDoc: boolean;
      })
    | null;
  packages: TutorFeePackage[];
  paymentMethods: { label: string; number: string; name?: string }[];
  paymentVerifyAvailable: boolean;
  accountPhone: string | null;
  accountPhoneVerified: boolean;
  contactRequests: {
    id: string;
    note: string;
    status: string;
    createdAt: string;
    guardianName: string;
    guardianImage: string | null;
    guardianPhone: string | null;
  }[];
  applications: {
    id: string;
    note: string;
    status: string;
    createdAt: string;
    guardianRequest: GuardianCardData;
  }[];
  matches: GuardianCardData[];
  payments: {
    id: string;
    amount: number;
    packageDays: number;
    kind: string;
    createdAt: string;
  }[];
}

interface AreaOpt {
  id: string;
  nameBn: string;
  nameEn: string;
}

const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";

export default function TutorDashboard() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["tutor-me"],
    queryFn: () => apiGet<Dashboard>("/api/tutors/me"),
  });
  const { data: areasData } = useQuery({
    queryKey: ["areas"],
    queryFn: () => apiGet<{ areas: AreaOpt[] }>("/api/areas"),
  });
  const areas = areasData?.areas ?? [];

  const profile = data?.profile ?? null;
  const [editing, setEditing] = useState(false);
  const showForm = editing || !profile;

  // Form state, seeded from the profile when editing starts.
  const [subjects, setSubjects] = useState<string[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [areaIds, setAreaIds] = useState<string[]>([]);
  const [online, setOnline] = useState(false);
  const [university, setUniversity] = useState("");
  const [department, setDepartment] = useState("");
  const [experience, setExperience] = useState("0");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [days, setDays] = useState("3");
  const [note, setNote] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoKey, setPhotoKey] = useState<string | null>(null);
  const [driveLink, setDriveLink] = useState("");
  const [contactPublic, setContactPublic] = useState(false);
  const [available, setAvailable] = useState(true);
  const [uploading, setUploading] = useState(false);

  const startEdit = () => {
    if (profile) {
      setSubjects(profile.subjects);
      setClasses(profile.classes);
      setAreaIds(profile.areas.map((a) => a.id));
      setOnline(profile.online);
      setUniversity(profile.university ?? "");
      setDepartment(profile.department ?? "");
      setExperience(String(profile.experienceYears));
      setSalaryMin(profile.salaryMin ? String(profile.salaryMin) : "");
      setSalaryMax(profile.salaryMax ? String(profile.salaryMax) : "");
      setDays(String(profile.daysPerWeek));
      setNote(profile.note);
      setPhotoUrl(profile.image ?? "");
      setPhotoKey(null);
      setContactPublic(profile.contactPublic);
      setAvailable(profile.isAvailable);
    }
    setEditing(true);
  };

  const toggleIn = (
    list: string[],
    setList: (v: string[]) => void,
    key: string,
  ) => setList(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

  const save = useMutation({
    mutationFn: () =>
      apiSend("/api/tutors/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjects,
          classes,
          areaIds,
          online,
          university,
          department,
          experienceYears: Number(experience) || 0,
          salaryMin: Number(salaryMin) || 0,
          salaryMax: Number(salaryMax) || 0,
          daysPerWeek: Number(days) || 3,
          note,
          photoUrl: photoUrl || null,
          photoStorageKey: photoKey,
          contactPublic,
          isAvailable: available,
        }),
      }),
    onSuccess: () => {
      toast.success(x("টিউটর প্রোফাইল সেভ হয়েছে", "Tutor profile saved"));
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey: ["tutor-me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const optimised = await optimiseImageFile(file);
      const form = new FormData();
      form.append("file", optimised);
      form.append("kind", "tutor-photo");
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const d = (await res.json()) as {
        url?: string;
        storageKey?: string;
        error?: string;
      };
      if (!res.ok || !d.url) throw new Error(d.error ?? "Upload failed");
      setPhotoUrl(d.url);
      setPhotoKey(d.storageKey ?? null);
      toast.success(x("ছবি আপলোড হয়েছে", "Photo uploaded"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : x("ছবি আপলোড হয়নি", "Photo upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const applyDrive = () => {
    const url = driveDirectUrl(driveLink);
    if (!url) {
      toast.error(x("Google Drive লিংক ঠিক নয়", "Google Drive link is not valid"));
      return;
    }
    setPhotoUrl(url);
    setPhotoKey(null);
    toast.success(x("Drive ছবি যোগ হয়েছে", "Drive photo added"));
  };

  // Verification document
  const [docFile, setDocFile] = useState<File | null>(null);
  const submitDoc = useMutation({
    mutationFn: async () => {
      if (!docFile) throw new Error(x("কাগজের ছবি বেছে নিন", "Choose the document photo"));
      const optimised = await optimiseImageFile(docFile).catch(() => docFile);
      const form = new FormData();
      form.append("file", optimised);
      const res = await fetch("/api/tutors/me/verification", {
        method: "POST",
        body: form,
      });
      const d = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(d.error ?? "Submission failed");
      return d;
    },
    onSuccess: () => {
      toast.success(x("যাচাইয়ের কাগজ জমা হয়েছে", "Verification document submitted"));
      setDocFile(null);
      void queryClient.invalidateQueries({ queryKey: ["tutor-me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Payment
  const [packageId, setPackageId] = useState("");
  const [trxId, setTrxId] = useState("");
  const [amount, setAmount] = useState("");
  const selectedPackage =
    data?.packages.find((p) => p.id === packageId) ?? data?.packages[0];
  const pay = useMutation({
    mutationFn: () =>
      apiSend<{ expiresAt: string; status: string }>("/api/tutors/me/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedPackage?.id,
          packageDays: selectedPackage?.days,
          trxId,
          amount: Number(amount) || selectedPackage?.price || 0,
        }),
      }),
    onSuccess: () => {
      toast.success(x("পেমেন্ট সফল, মেয়াদ বাড়ানো হয়েছে", "Payment successful, access extended"));
      setTrxId("");
      void queryClient.invalidateQueries({ queryKey: ["tutor-me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const decideContact = useMutation({
    mutationFn: (input: { id: string; action: "accept" | "decline" }) =>
      apiSend(`/api/tutors/contact-requests/${input.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: input.action }),
      }),
    onSuccess: () => {
      toast.success(x("সিদ্ধান্ত সেভ হয়েছে", "Decision saved"));
      void queryClient.invalidateQueries({ queryKey: ["tutor-me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleAvailable = useMutation({
    mutationFn: (next: boolean) =>
      apiSend("/api/tutors/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjects: profile?.subjects ?? [],
          classes: profile?.classes ?? [],
          areaIds: profile?.areas.map((a) => a.id) ?? [],
          online: profile?.online ?? false,
          university: profile?.university ?? "",
          department: profile?.department ?? "",
          experienceYears: profile?.experienceYears ?? 0,
          salaryMin: profile?.salaryMin ?? 0,
          salaryMax: profile?.salaryMax ?? 0,
          daysPerWeek: profile?.daysPerWeek ?? 3,
          note: profile?.note ?? "",
          photoUrl: profile?.image ?? null,
          contactPublic: profile?.contactPublic ?? false,
          isAvailable: next,
        }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["tutor-me"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  if (isPending) {
    return (
      <div className="container py-6">
        <SkeletonList rows={5} label={x("টিউটর প্রোফাইল লোড হচ্ছে", "Loading tutor profile")} />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="container py-10">
        <Empty
          icon="TriangleAlert"
          title={x("লোড হয়নি", "Did not load")}
          text={x("আবার চেষ্টা করুন।", "Please try again.")}
          action={<Btn size="sm" v="secondary" onClick={() => void refetch()}>{x("আবার চেষ্টা", "Retry")}</Btn>}
        />
      </div>
    );
  }

  const left = daysLeft(profile?.expiresAt ?? null);
  const expiryText = profile?.expiresAt
    ? new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(profile.expiresAt))
    : null;

  return (
    <div className="container py-6 grid gap-5">
      <header className="grid gap-1">
        <h1 className="font-serif font-bold text-[26px] md:text-[32px]">
          {profile
            ? x("আমার টিউটর প্রোফাইল", "My tutor profile")
            : x("টিউটর হিসেবে যোগ দিন", "Become a tutor")}
        </h1>
        <p className="text-muted text-[15px]">
          {x(
            "বিষয়, ক্লাস আর এলাকা দিয়ে প্রোফাইল সাজান। যাচাই আর ফি-এর পর প্রোফাইল সবার জন্য খুলবে।",
            "Set up your subjects, classes and areas. After verification and the fee, your profile goes public.",
          )}
        </p>
      </header>

      {profile && !editing && (
        <section className="bg-surface border border-line rounded-lg p-4 grid gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Avatar n={profile.name} s={56} img={profile.image} />
            <div className="flex-1 min-w-0">
              <div className="font-bold flex items-center gap-2 flex-wrap">
                {profile.name}
                <TutorStatusBadge status={profile.status} />
                {profile.verified && (
                  <span className="inline-flex items-center gap-1 text-accent text-[13px]">
                    <Icon n="BadgeCheck" s={15} />
                    {x("যাচাইকৃত টিউটর", "Verified tutor")}
                  </span>
                )}
              </div>
              <p className="text-[13px] text-muted">
                {profile.subjects.map((s) => tutorSubjectLabel(s, lang)).join(", ")}
                {" · "}
                {profile.classes.map((c) => tutorClassLabel(c, lang)).join(", ")}
              </p>
              {expiryText && (
                <p className="text-[13px]">
                  {x(
                    `মেয়াদ শেষ: ${expiryText} (আর ${n(left)} দিন)`,
                    `Expires: ${expiryText} (${left} day(s) left)`,
                  )}
                </p>
              )}
            </div>
            <Btn size="sm" v="secondary" icon="Pencil" onClick={startEdit}>
              {x("সম্পাদনা", "Edit")}
            </Btn>
            <Link
              href={`/tutors/${profile.id}`}
              className="inline-flex items-center h-11 px-3 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
            >
              {x("পাবলিক প্রোফাইল", "Public profile")}
            </Link>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
            <span className="text-[14px] font-medium">
              {x("এখন নতুন টিউশন নিচ্ছি", "Taking new tuition now")}
            </span>
            <Switch
              on={profile.isAvailable}
              loading={toggleAvailable.isPending}
              ariaLabel={x("উপলব্ধতা", "Availability")}
              onChange={(v) => toggleAvailable.mutate(v)}
            />
          </div>
          {profile.status === "REJECTED" && profile.rejectReason && (
            <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[14px] text-bad">
              {x("প্রত্যাখ্যানের কারণ: ", "Rejection reason: ")}
              {profile.rejectReason}
            </p>
          )}
          {profile.status === "SUSPENDED" && profile.suspendedReason && (
            <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[14px] text-bad">
              {x("বন্ধের কারণ: ", "Suspension reason: ")}
              {profile.suspendedReason}
            </p>
          )}
        </section>
      )}

      {showForm && (
        <section className="bg-surface border border-line rounded-lg p-4 grid gap-4">
          <h2 className="font-bold text-[17px]">
            {profile ? x("প্রোফাইল সম্পাদনা", "Edit profile") : x("টিউটর প্রোফাইল তৈরি করুন", "Create tutor profile")}
          </h2>
          <Field label={x("বিষয়", "Subjects")}>
            <span className="flex flex-wrap gap-2">
              {TUTOR_SUBJECTS.map((s) => (
                <Chip
                  key={s.key}
                  on={subjects.includes(s.key)}
                  onClick={() => toggleIn(subjects, setSubjects, s.key)}
                >
                  {lang === "bn" ? s.bn : s.en}
                </Chip>
              ))}
            </span>
          </Field>
          <Field label={x("ক্লাস", "Classes")}>
            <span className="flex flex-wrap gap-2">
              {TUTOR_CLASSES.map((c) => (
                <Chip
                  key={c.key}
                  on={classes.includes(c.key)}
                  onClick={() => toggleIn(classes, setClasses, c.key)}
                >
                  {lang === "bn" ? c.bn : c.en}
                </Chip>
              ))}
            </span>
          </Field>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[14px] font-medium">
              {x("অনলাইনে পড়াই", "I teach online")}
            </span>
            <Switch on={online} ariaLabel={x("অনলাইন", "Online")} onChange={setOnline} />
          </div>
          <Field
            label={x("এলাকা", "Areas")}
            hint={
              areas.length === 0
                ? x("এখনো কোনো এলাকা চালু হয়নি। অনলাইন চালু করে এগিয়ে যান।", "No areas are live yet. Turn on online to continue.")
                : undefined
            }
          >
            <span className="flex flex-wrap gap-2">
              {areas.map((a) => (
                <Chip
                  key={a.id}
                  on={areaIds.includes(a.id)}
                  onClick={() => toggleIn(areaIds, setAreaIds, a.id)}
                >
                  {lang === "bn" ? a.nameBn : a.nameEn}
                </Chip>
              ))}
            </span>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={x("বিশ্ববিদ্যালয় / প্রতিষ্ঠান", "University / institution")}>
              <input className={inputCls} value={university} onChange={(e) => setUniversity(e.target.value)} maxLength={120} />
            </Field>
            <Field label={x("বিভাগ", "Department")}>
              <input className={inputCls} value={department} onChange={(e) => setDepartment(e.target.value)} maxLength={120} />
            </Field>
            <Field label={x("অভিজ্ঞতা (বছর)", "Experience (years)")}>
              <input className={inputCls} inputMode="numeric" value={experience} onChange={(e) => setExperience(e.target.value)} />
            </Field>
            <Field label={x("সপ্তাহে কয় দিন", "Days per week")}>
              <NativeSelect
                value={days}
                onChange={setDays}
                options={[1, 2, 3, 4, 5, 6, 7].map((d) => ({
                  value: String(d),
                  label: x(`${n(d)} দিন`, `${d} day(s)`),
                }))}
              />
            </Field>
            <Field label={x("প্রত্যাশিত বেতন, সর্বনিম্ন (টাকা/মাস)", "Expected salary, minimum (BDT/month)")}>
              <input className={inputCls} inputMode="numeric" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} placeholder="3000" />
            </Field>
            <Field label={x("প্রত্যাশিত বেতন, সর্বোচ্চ (টাকা/মাস)", "Expected salary, maximum (BDT/month)")}>
              <input className={inputCls} inputMode="numeric" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} placeholder="5000" />
            </Field>
          </div>
          <Field
            label={x("ছোট নোট", "Short note")}
            hint={x(
              `সর্বোচ্চ ২০০ অক্ষর, এখন ${n(note.length)}। ফোন নম্বর দেওয়া যাবে না।`,
              `At most 200 characters, now ${note.length}. No phone number.`,
            )}
          >
            <textarea
              className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
              rows={3}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          <Field label={x("ছবি", "Photo")}>
            <span className="grid gap-2">
              {photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="" className="w-24 h-24 rounded-lg object-cover border border-line" />
              )}
              <input
                type="file"
                accept="image/*"
                aria-label={x("ছবি আপলোড", "Upload photo")}
                onChange={(e) => void uploadPhoto(e.target.files?.[0])}
                className="text-[14px]"
              />
              {uploading && <span className="text-[13px] text-muted">{x("আপলোড হচ্ছে…", "Uploading…")}</span>}
              <span className="flex gap-2 flex-wrap">
                <input
                  className={`${inputCls} flex-1 min-w-52`}
                  value={driveLink}
                  onChange={(e) => setDriveLink(e.target.value)}
                  placeholder={x("অথবা Google Drive ছবির লিংক", "Or a Google Drive photo link")}
                />
                <Btn size="sm" v="secondary" onClick={applyDrive}>
                  {x("Drive লিংক যোগ করুন", "Add Drive link")}
                </Btn>
              </span>
            </span>
          </Field>
          <div className="flex items-center justify-between gap-3">
            <span className="grid">
              <span className="text-[14px] font-medium">
                {x("যোগাযোগের নম্বর সবার জন্য খোলা", "Contact number public")}
              </span>
              <span className="text-[13px] text-muted">
                {data.accountPhone
                  ? x(
                      `আপনার অ্যাকাউন্টের নম্বর ${num(data.accountPhone, lang)} দেখানো হবে। বন্ধ থাকলে অনুরোধ গ্রহণের পরই নম্বর দেখা যাবে।`,
                      `Your account number ${data.accountPhone} will show. When off, it shows only after you accept a request.`,
                    )
                  : x(
                      "অ্যাকাউন্টে ফোন নম্বর নেই। প্রোফাইল সেটিংস থেকে নম্বর যোগ করুন।",
                      "No phone number on your account. Add one in profile settings.",
                    )}
              </span>
            </span>
            <Switch on={contactPublic} ariaLabel={x("যোগাযোগ খোলা", "Contact public")} onChange={setContactPublic} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[14px] font-medium">
              {x("এখন নতুন টিউশন নিচ্ছি", "Taking new tuition now")}
            </span>
            <Switch on={available} ariaLabel={x("উপলব্ধতা", "Availability")} onChange={setAvailable} />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Btn st={save.isPending ? "disabled" : "default"} onClick={() => save.mutate()}>
              {save.isPending ? x("সেভ হচ্ছে…", "Saving…") : x("প্রোফাইল সেভ করুন", "Save profile")}
            </Btn>
            {profile && (
              <Btn v="secondary" onClick={() => setEditing(false)}>
                {x("বাতিল", "Cancel")}
              </Btn>
            )}
          </div>
        </section>
      )}

      {profile && !profile.verified && (
        <section className="bg-surface border border-line rounded-lg p-4 grid gap-3">
          <h2 className="font-bold text-[17px]">{x("যাচাইকরণ", "Verification")}</h2>
          <p className="text-[14px] text-muted leading-relaxed">
            {x(
              "ছাত্র আইডি কার্ড বা একাডেমিক সার্টিফিকেটের ছবি দিন। শুধু অ্যাডমিন দেখতে পাবেন, সিদ্ধান্তের পর ছবিটি মুছে ফেলা হবে, শুধু যাচাইকৃত চিহ্ন থাকবে।",
              "Upload a student ID card or academic certificate photo. Only admins can view it, and the image is deleted after the decision. Only the verified mark stays.",
            )}
          </p>
          {profile.hasVerificationDoc && (
            <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[14px] text-warn">
              {x("কাগজ জমা হয়েছে, অ্যাডমিনের সিদ্ধান্তের অপেক্ষায়।", "Document submitted, waiting for the admin decision.")}
            </p>
          )}
          {profile.verificationRejectReason && (
            <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[14px] text-bad">
              {x("আগের সিদ্ধান্ত: ", "Previous decision: ")}
              {profile.verificationRejectReason}
            </p>
          )}
          <input
            type="file"
            accept="image/*"
            aria-label={x("যাচাইয়ের কাগজ", "Verification document")}
            onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
            className="text-[14px]"
          />
          <span>
            <Btn
              st={submitDoc.isPending || !docFile ? "disabled" : "default"}
              onClick={() => submitDoc.mutate()}
            >
              {submitDoc.isPending ? x("জমা হচ্ছে…", "Submitting…") : x("কাগজ জমা দিন", "Submit document")}
            </Btn>
          </span>
        </section>
      )}

      {profile && (
        <section className="bg-surface border border-line rounded-lg p-4 grid gap-3">
          <h2 className="font-bold text-[17px]">
            {profile.status === "ACTIVE" || left > 0
              ? x("মেয়াদ বাড়ান / নবায়ন", "Extend / renew")
              : x("ফি প্যাকেজ", "Fee package")}
          </h2>
          {expiryText && (
            <p className="text-[14px]">
              {x(
                `বর্তমান মেয়াদ শেষ: ${expiryText} (আর ${n(left)} দিন)`,
                `Current expiry: ${expiryText} (${left} day(s) left)`,
              )}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-3">
            {data.packages.map((p) => {
              const active = selectedPackage?.id === p.id;
              return (
                <button
                  key={p.id ?? p.days}
                  type="button"
                  onClick={() => {
                    setPackageId(p.id ?? "");
                    setAmount(p.price ? String(p.price) : "");
                  }}
                  className={
                    active
                      ? "rounded-lg border border-accent bg-accent-s p-3 text-left cursor-pointer"
                      : "rounded-lg border border-line bg-surface p-3 text-left hover:border-accent cursor-pointer"
                  }
                >
                  <span className="font-bold block">
                    {lang === "bn" ? p.nameBn : p.nameEn}
                  </span>
                  <span className="text-[13px] text-muted block">
                    {x(`${n(p.days)} দিন`, `${p.days} days`)}
                  </span>
                  <span className="font-serif font-bold block mt-1">
                    {p.price === 0 ? x("ফ্রি", "Free") : <Money v={p.price} />}
                  </span>
                </button>
              );
            })}
          </div>
          {selectedPackage && selectedPackage.price > 0 && (
            <div className="grid gap-3">
              {data.paymentMethods.length > 0 ? (
                <div className="grid gap-1 text-[14px]">
                  <span className="font-medium">
                    {x("এই নম্বরে টাকা পাঠান:", "Send the fee to:")}
                  </span>
                  {data.paymentMethods.map((m) => (
                    <span key={`${m.label}-${m.number}`} className="flex flex-wrap items-center gap-2">
                      <b>{m.label}</b>
                      <span>{num(m.number, lang)}</span>
                      {m.name && <span className="text-muted">({m.name})</span>}
                      <button
                        type="button"
                        onClick={() => void navigator.clipboard?.writeText(m.number)}
                        className="inline-flex items-center gap-1 text-accent font-semibold cursor-pointer"
                      >
                        <Icon n="Copy" s={14} />
                        {x("কপি", "Copy")}
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-muted">
                  {x("পেমেন্টের নম্বর এখনো দেওয়া হয়নি।", "Payment numbers are not set yet.")}
                </p>
              )}
              {!data.paymentVerifyAvailable && (
                <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[14px] text-warn">
                  {x(
                    "এই মুহূর্তে অনলাইন ভেরিফিকেশন সম্পন্ন করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
                    "Online verification could not be completed right now. Please try again after a while.",
                  )}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="TrxID">
                  <input
                    className={`${inputCls} font-mono uppercase`}
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                    placeholder="9H4K2LMQ1A"
                    autoComplete="off"
                  />
                </Field>
                <Field label={x("কত টাকা পাঠিয়েছেন", "Amount paid")}>
                  <input
                    className={inputCls}
                    inputMode="numeric"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </Field>
              </div>
            </div>
          )}
          <span>
            <Btn st={pay.isPending || !selectedPackage ? "disabled" : "default"} onClick={() => pay.mutate()}>
              {pay.isPending
                ? x("যাচাই হচ্ছে…", "Verifying…")
                : selectedPackage?.price === 0
                  ? x("ফ্রি প্যাকেজ চালু করুন", "Activate free package")
                  : x("পেমেন্ট যাচাই করুন", "Verify payment")}
            </Btn>
          </span>
          {data.payments.length > 0 && (
            <div className="border-t border-line pt-3 grid gap-1 text-[13px] text-muted">
              <b className="text-ink">{x("পেমেন্টের হিসাব", "Payment history")}</b>
              {data.payments.map((p) => (
                <span key={p.id}>
                  {new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB").format(new Date(p.createdAt))}
                  {" · "}
                  {x(`${n(p.packageDays)} দিন`, `${p.packageDays} days`)}
                  {" · "}
                  {p.amount > 0 ? <Money v={p.amount} /> : x("ফ্রি", "Free")}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {profile && (
        <section className="grid gap-3">
          <h2 className="font-serif font-bold text-[20px]">
            {x("যোগাযোগের অনুরোধ", "Contact requests")}
          </h2>
          {data.contactRequests.length === 0 ? (
            <Empty
              icon="Inbox"
              title={x("কোনো অনুরোধ নেই", "No requests yet")}
              text={x("অভিভাবক যোগাযোগ চাইলে এখানে দেখা যাবে।", "Guardian contact requests will appear here.")}
            />
          ) : (
            data.contactRequests.map((c) => (
              <article key={c.id} className="bg-surface border border-line rounded-lg p-4 grid gap-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <Avatar n={c.guardianName} s={40} img={c.guardianImage} />
                  <b className="flex-1">{c.guardianName}</b>
                  <TutorStatusBadge status={c.status === "PENDING" ? "PENDING" : c.status === "ACCEPTED" ? "APPROVED" : "REJECTED"} />
                </div>
                {c.note && <p className="text-[14px]">{c.note}</p>}
                {c.status === "PENDING" && (
                  <span className="flex gap-2 flex-wrap">
                    <Btn size="sm" onClick={() => decideContact.mutate({ id: c.id, action: "accept" })}>
                      {x("গ্রহণ করুন", "Accept")}
                    </Btn>
                    <Btn size="sm" v="secondary" onClick={() => decideContact.mutate({ id: c.id, action: "decline" })}>
                      {x("প্রত্যাখ্যান", "Decline")}
                    </Btn>
                  </span>
                )}
                {c.status === "ACCEPTED" && c.guardianPhone && (
                  <ContactPhone phone={c.guardianPhone} />
                )}
              </article>
            ))
          )}
        </section>
      )}

      {profile && data.matches.length > 0 && (
        <section className="grid gap-3">
          <h2 className="font-serif font-bold text-[20px]">
            {x("আপনার সাথে মিলে যাওয়া টিউটর চাওয়া পোস্ট", "Tutor-wanted posts matching you")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.matches.map((m) => (
              <GuardianCard key={m.id} post={m} />
            ))}
          </div>
        </section>
      )}

      {profile && (
        <section className="grid gap-3">
          <h2 className="font-serif font-bold text-[20px]">
            {x("আমার আবেদন", "My applications")}
          </h2>
          {data.applications.length === 0 ? (
            <Empty
              icon="Send"
              title={x("কোনো আবেদন নেই", "No applications yet")}
              text={x("টিউটর চাওয়া পোস্টে আবেদন করলে এখানে দেখা যাবে।", "Applications to tutor-wanted posts will appear here.")}
              action={
                <Link href="/tutors/wanted" className="text-accent font-semibold">
                  {x("টিউটর চাওয়া পোস্ট দেখুন", "See tutor-wanted posts")}
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.applications.map((a) => (
                <div key={a.id} className="grid gap-2">
                  <GuardianCard post={a.guardianRequest} />
                  <span className="flex items-center gap-2 text-[13px]">
                    <TutorStatusBadge status={a.status === "PENDING" ? "PENDING" : a.status === "ACCEPTED" ? "APPROVED" : "REJECTED"} />
                    {a.status === "ACCEPTED" && a.guardianRequest.guardianPhone && (
                      <ContactPhone phone={a.guardianRequest.guardianPhone} />
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
