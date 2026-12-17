// HatBadal — my tutor profile dashboard: create/edit form,
// verification document upload, fee packages + pay/renew,
// availability, contact requests received, applications sent,
// matching guardian posts. Module-gated by the page wrapper.
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { num, useLang, useT2 } from "@/lib/i18n";
import { apiGet, apiSend, isUnauthorized } from "@/lib/api";
import SignInRequired from "@/components/auth/SignInRequired";
import { fetchUploadLimits, optimiseImageFile, optimiseTutorPhotoFile } from "@/lib/media";
import FramedImage from "@/components/FramedImage";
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
  Modal,
  Money,
  NativeSelect,
  SkeletonList,
} from "@/components/ui";
import {
  ContactPhone,
  GuardianCard,
  SalaryField,
  ToggleRow,
  TutorStatusBadge,
  UploadButton,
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
        verificationDocCount: number;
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
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["tutor-me"],
    queryFn: () => apiGet<Dashboard>("/api/tutors/me"),
  });
  const { data: areasData } = useQuery({
    queryKey: ["areas"],
    queryFn: () => apiGet<{ areas: AreaOpt[] }>("/api/areas").then((d) => (Array.isArray(d?.areas) ? d.areas : [])),
  });
  const areas = Array.isArray(areasData) ? areasData : [];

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
  const [photoLimits, setPhotoLimits] = useState({ dimension: 300, maxKb: 15 });
  const [sensitiveReview, setSensitiveReview] = useState(true);
  const [contactPublic, setContactPublic] = useState(false);
  const [available, setAvailable] = useState(true);
  const [isPublic, setIsPublic] = useState(true);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/site-info").then((r) => r.json()).then((d) => { if (!cancelled) setSensitiveReview(d.tutorSensitiveChangeRequiresReview !== false); }).catch(() => null);
    fetchUploadLimits().then((l) => {
      if (!cancelled)
        setPhotoLimits({ dimension: l.tutorPhotoDimension, maxKb: l.tutorPhotoMaxSizeKb });
    });
    return () => { cancelled = true; };
  }, []);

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
      setIsPublic(profile.isPublic);
    }
    setEditing(true);
  };

  const toggleIn = (
    list: string[],
    setList: (v: string[]) => void,
    key: string,
  ) => setList(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

  const [confirmSensitive, setConfirmSensitive] = useState(false);
  const sensitiveChanged = (() => {
    if (!profile?.verified || !sensitiveReview) return [] as string[];
    const same = (a: string[], b: string[]) =>
      [...a].sort().join(",") === [...b].sort().join(",");
    const out: string[] = [];
    if (!same(profile.subjects, subjects)) out.push(x("বিষয়", "subjects"));
    if (!same(profile.classes, classes)) out.push(x("ক্লাস", "classes"));
    if ((profile.university ?? "") !== university.trim()) out.push(x("বিশ্ববিদ্যালয়", "university"));
    if ((profile.department ?? "") !== department.trim()) out.push(x("বিভাগ", "department"));
    if (profile.experienceYears !== (Number(experience) || 0)) out.push(x("অভিজ্ঞতা", "experience"));
    if ((profile.image ?? "") !== photoUrl) out.push(x("ছবি", "photo"));
    return out;
  })();
  const save = useMutation({
    mutationFn: (confirmSensitiveChange: boolean) =>
      apiSend<{ pendingReview?: boolean }>("/api/tutors/me", {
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
          isPublic,
          confirmSensitiveChange,
        }),
      }),
    onSuccess: (d: { pendingReview?: boolean }) => {
      setConfirmSensitive(false);
      toast.success(
        d?.pendingReview
          ? x("সেভ হয়েছে, প্রোফাইল আবার যাচাইয়ে গেছে", "Saved; your profile is back in review")
          : x("টিউটর প্রোফাইল সেভ হয়েছে", "Tutor profile saved"),
      );
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey: ["tutor-me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const optimised = await optimiseTutorPhotoFile(file);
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

  const removePhoto = () => {
    setPhotoUrl("");
    setPhotoKey(null);
  };

  // Verification documents: 1-2, each upload OR Drive link.
  const [docFiles, setDocFiles] = useState<(File | null)[]>([null, null]);
  const [docPreviews, setDocPreviews] = useState<(string | null)[]>([null, null]);
  const [docDrives, setDocDrives] = useState<string[]>(["", ""]);
  const setDocFileAt = (i: number, file: File | undefined) => {
    setDocFiles((prev) => prev.map((f, j) => (j === i ? (file ?? null) : f)));
    setDocPreviews((prev) => {
      if (prev[i]) URL.revokeObjectURL(prev[i] as string);
      return prev.map((u, j) =>
        j === i ? (file ? URL.createObjectURL(file) : null) : u,
      );
    });
  };
  const setDocDriveAt = (i: number, value: string) =>
    setDocDrives((prev) => prev.map((d, j) => (j === i ? value : d)));
  const hasDocInput = docFiles.some(Boolean) || docDrives.some((d) => d.trim());
  const submitDoc = useMutation({
    mutationFn: async () => {
      const form = new FormData();
      let count = 0;
      for (let i = 0; i < 2; i++) {
        const file = docFiles[i];
        const drive = docDrives[i].trim();
        if (file && drive)
          throw new Error(
            x(
              `কাগজ ${n(i + 1)}: হয় ছবি আপলোড করুন, নয়তো Drive লিংক দিন। দুটো একসাথে নয়।`,
              `Document ${i + 1}: give either an upload or a Drive link, not both.`,
            ),
          );
        if (file) {
          const optimised = await optimiseImageFile(file).catch(() => file);
          form.append(i === 0 ? "file" : "file2", optimised);
          count++;
        } else if (drive) {
          form.append(i === 0 ? "driveUrl" : "driveUrl2", drive);
          count++;
        }
      }
      if (count === 0)
        throw new Error(
          x(
            "কমপক্ষে একটি কাগজ দিন: ছবি আপলোড করুন অথবা public Drive লিংক দিন।",
            "Give at least one document: upload a photo or give a public Drive link.",
          ),
        );
      const res = await fetch("/api/tutors/me/verification", {
        method: "POST",
        body: form,
      });
      const d = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(d.error ?? "Submission failed");
      return d;
    },
    onSuccess: () => {
      toast.success(x("যাচাইয়ের কাগজ জমা হয়েছে", "Verification documents submitted"));
      setDocFiles([null, null]);
      setDocPreviews([null, null]);
      setDocDrives(["", ""]);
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
    mutationFn: (next: { isAvailable?: boolean; isPublic?: boolean }) =>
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
          isAvailable: next.isAvailable ?? profile?.isAvailable ?? true,
          isPublic: next.isPublic ?? profile?.isPublic ?? true,
        }),
      }),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: ["tutor-me"] });
      const prev = queryClient.getQueryData<Dashboard>(["tutor-me"]);
      queryClient.setQueryData<Dashboard>(["tutor-me"], (old) =>
        old?.profile
          ? {
              ...old,
              profile: {
                ...old.profile,
                isAvailable: next.isAvailable ?? old.profile.isAvailable,
                isPublic: next.isPublic ?? old.profile.isPublic,
              },
            }
          : old,
      );
      return { prev };
    },
    onSuccess: (_d, next) => {
      if (next.isPublic === false)
        toast.success(x("প্রোফাইল লুকানো হয়েছে, এখন কেউ দেখতে পাবে না", "Profile hidden; nobody can see it now"));
      else if (next.isPublic === true)
        toast.success(x("প্রোফাইল আবার সবার জন্য চালু হয়েছে", "Profile is public again"));
    },
    onError: (e: Error, _next, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["tutor-me"], ctx.prev);
      toast.error(e.message);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["tutor-me"] });
    },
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
        {isUnauthorized(error) ? (
          <SignInRequired
            nextPath="/profile/tutor"
            icon="GraduationCap"
            text={[
              "টিউটর প্রোফাইল দেখতে সাইন ইন করা থাকতে হবে।",
              "You need to be signed in to see your tutor profile.",
            ]}
          />
        ) : (
        <Empty
          icon="TriangleAlert"
          title={x("লোড হয়নি", "Did not load")}
          text={x("আবার চেষ্টা করুন।", "Please try again.")}
          action={<Btn size="sm" v="secondary" onClick={() => void refetch()}>{x("আবার চেষ্টা", "Retry")}</Btn>}
        />
        )}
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
          <div className="grid gap-3">
            <div className="flex items-center gap-3 min-w-0">
            <Avatar n={profile.name} s={56} img={profile.image} />
            <div className="flex-1 min-w-0">
              <div className="font-bold flex items-center gap-2 flex-wrap">
                {profile.name}
                <TutorStatusBadge status={profile.status} />
                {!profile.isPublic && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface2 border border-line px-2 py-0.5 text-[13px] text-muted">
                    <Icon n="EyeOff" s={14} />
                    {x("লুকানো", "Hidden")}
                  </span>
                )}
              </div>
              {profile.verified && (
                <span className="inline-flex items-center gap-1 text-accent text-[13px] font-semibold mt-0.5">
                  <Icon n="BadgeCheck" s={15} />
                  {x("যাচাইকৃত টিউটর", "Verified tutor")}
                </span>
              )}
            </div>
            </div>
            <div className="grid gap-1 min-w-0">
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
            <div className="flex flex-wrap gap-2">
            <Btn size="sm" v="secondary" icon="Pencil" onClick={startEdit}>
              {x("এডিট করুন", "Edit")}
            </Btn>
            <Link
              href={`/tutors/${profile.id}`}
              className="inline-flex items-center h-11 px-3 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
            >
              {x("পাবলিক প্রোফাইল", "Public profile")}
            </Link>
          </div>
            </div>
          <div className="border-t border-line pt-3 grid items-stretch gap-2 md:grid-cols-2">
            <ToggleRow
              icon="CalendarCheck"
              label={x("এখন নতুন টিউশন নিচ্ছি", "Taking new tuition now")}
              hint={x(
                "বন্ধ থাকলে প্রোফাইলে ব্যস্ত দেখাবে, তবে প্রোফাইল সবাই দেখতে পাবে।",
                "When off, your profile shows as busy, but everyone can still see it.",
              )}
              on={profile.isAvailable}
              loading={toggleAvailable.isPending && toggleAvailable.variables?.isAvailable !== undefined}
              ariaLabel={x("উপলব্ধতা", "Availability")}
              onChange={(v) => toggleAvailable.mutate({ isAvailable: v })}
            />
            <ToggleRow
              icon="Eye"
              label={x("প্রোফাইল সবার জন্য চালু", "Profile visible to everyone")}
              hint={x(
                "বন্ধ করলে প্রোফাইল পুরোপুরি লুকিয়ে যাবে: তালিকা, খোঁজ আর matching এ আসবে না, কেউ যোগাযোগও করতে পারবে না। আপনি নিজে সম্পাদনা করে যেকোনো সময় আবার চালু করতে পারবেন।",
                "Turn off to hide your profile completely: it leaves the list, search and matching, and nobody can contact you. You can still edit it and turn it back on anytime.",
              )}
              on={profile.isPublic}
              loading={toggleAvailable.isPending && toggleAvailable.variables?.isPublic !== undefined}
              ariaLabel={x("প্রোফাইল দৃশ্যমানতা", "Profile visibility")}
              onChange={(v) => toggleAvailable.mutate({ isPublic: v })}
            />
          </div>
          {!profile.isPublic && (
            <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[14px] text-warn">
              {x(
                "আপনার প্রোফাইল এখন লুকানো আছে। অভিভাবকরা এটি দেখতে বা যোগাযোগ করতে পারছেন না।",
                "Your profile is hidden right now. Guardians cannot see it or contact you.",
              )}
            </p>
          )}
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
            {profile ? x("প্রোফাইল এডিট করুন", "Edit profile") : x("টিউটর প্রোফাইল তৈরি করুন", "Create tutor profile")}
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
          <ToggleRow
            label={x("অনলাইনে পড়াই", "I teach online")}
            hint={x(
              "Zoom বা Facebook Live এ পড়ালে চালু রাখুন।",
              "Keep on if you teach over Zoom or Facebook Live.",
            )}
            on={online}
            ariaLabel={x("অনলাইন", "Online")}
            onChange={setOnline}
          />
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
            <Field label={`${x("বিশ্ববিদ্যালয় / প্রতিষ্ঠান", "University / institution")} · ${n(university.length)}/${n(120)}`}>
              <input className={inputCls} value={university} onChange={(e) => setUniversity(e.target.value)} maxLength={120} />
            </Field>
            <Field label={`${x("বিভাগ", "Department")} · ${n(department.length)}/${n(120)}`}>
              <input className={inputCls} value={department} onChange={(e) => setDepartment(e.target.value)} maxLength={120} />
            </Field>
            <Field label={x("অভিজ্ঞতা (বছর)", "Experience (years)")} hint={x(`সর্বোচ্চ ${n(60)} বছর`, "Maximum 60 years")}>
              <input className={inputCls} inputMode="numeric" value={experience} onChange={(e) => setExperience(e.target.value.replace(/[^0-9]/g, "").slice(0, 2))} />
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
            <SalaryField
              label={x("প্রত্যাশিত বেতন, সর্বনিম্ন (টাকা/মাস)", "Expected salary, minimum (BDT/month)")}
              value={salaryMin}
              onChange={setSalaryMin}
              placeholder="3000"
            />
            <SalaryField
              label={x("প্রত্যাশিত বেতন, সর্বোচ্চ (টাকা/মাস)", "Expected salary, maximum (BDT/month)")}
              value={salaryMax}
              onChange={setSalaryMax}
              placeholder="5000"
            />
          </div>
          <Field
            label={x("ছোট নোট", "Short note")}
            hint={x(
              `সর্বোচ্চ ৫০০ অক্ষর, এখন ${n(note.length)}/${n(500)}। ফোন নম্বর দেওয়া যাবে না।`,
              `At most 500 characters, now ${note.length}/500. No phone number.`,
            )}
          >
            <textarea
              className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
              rows={4}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          <section className="grid gap-3 rounded-lg border border-line bg-surface2 p-3">
            <div className="grid gap-1">
              <h3 className="font-bold text-[15px]">
                {x(
                  "আপনার নিজের ছবি (ঐচ্ছিক, দিলে ভালো)",
                  "Your own photo (optional, recommended)",
                )}
              </h3>
              <p className="text-[13px] text-muted leading-relaxed">
                {x(
                  "এই ছবি আপনার public tutor profile এ সবাই দেখতে পাবে। নিজের পরিষ্কার ছবি থাকলে অভিভাবকের আস্থা বাড়ে। ছবি না দিলে account এর ছবি দেখাতে পারে। এটি যাচাইয়ের কাগজ নয়, যাচাইয়ের কাগজ আলাদা section এ দিতে হবে।",
                  "Everyone sees this photo on your public tutor profile. A clear photo of yourself builds guardian trust. Without one, your account photo may show. This is not a verification document; documents go in the separate section below.",
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-start gap-3">
              {photoUrl ? (
                <span className="block w-32 shrink-0">
                  <FramedImage aspectClass="aspect-square"
                    src={photoUrl}
                    alt={x("আপনার নিজের ছবির preview", "Preview of your own photo")}
                    sizes="128px"
                    className="rounded-lg border border-line"
                  />
                </span>
              ) : (
                <span className="grid aspect-square w-32 shrink-0 place-items-center rounded-lg border border-dashed border-line bg-surface text-muted">
                  <Icon n="ImagePlus" s={26} />
                </span>
              )}
              <span className="grid gap-2">
                <span className="flex flex-wrap gap-2">
                  <UploadButton
                    label={
                      uploading
                        ? x("আপলোড হচ্ছে…", "Uploading…")
                        : photoUrl
                          ? x("নিজের ছবি বদলান", "Change your photo")
                          : x("নিজের ছবি আপলোড করুন", "Upload your photo")
                    }
                    ariaLabel={x("নিজের ছবি আপলোড", "Upload your own photo")}
                    disabled={uploading}
                    onFile={(f) => void uploadPhoto(f)}
                  />
                  {photoUrl && (
                    <Btn size="sm" v="secondary" icon="Trash2" onClick={removePhoto}>
                      {x("ছবি সরান", "Remove photo")}
                    </Btn>
                  )}
                </span>
                <span className="text-[13px] text-muted">
                  {x(
                    `Google account-এর ছবি রাখা যাবে, চাইলে নিজের ছবি আপলোড করে বদলান। Drive লিংক নয়। আপলোড করা ছবি বর্গ করে ${n(photoLimits.dimension)}×${n(photoLimits.dimension)} পিক্সেল, সর্বোচ্চ ${n(photoLimits.maxKb)} KB করে রাখা হবে।`,
                    `You can keep your Google account photo, or upload your own to replace it. No Drive link. An uploaded photo is squared to ${photoLimits.dimension}×${photoLimits.dimension}px, at most ${photoLimits.maxKb} KB.`,
                  )}
                </span>
              </span>
            </div>
            {photoUrl.startsWith("https://drive.google.com/") && (
              <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[13px] text-warn">
                {x(
                  "এটি আগের Drive ছবি, এখনো দেখাচ্ছে। নতুন নিয়মে ছবি শুধু আপলোড হয়, চাইলে নতুন ছবি আপলোড করে বদলে নিন।",
                  "This is your earlier Drive photo and still shows. Photos are upload only now; upload a new one to replace it.",
                )}
              </p>
            )}
          </section>
          <div className="grid gap-2 md:grid-cols-2">
            <ToggleRow
              icon="Phone"
              label={x("যোগাযোগের নম্বর সবার জন্য খোলা", "Contact number public")}
              hint={
                data.accountPhone
                  ? x(
                      `চালু থাকলে আপনার নম্বর ${num(data.accountPhone, lang)} সবাই দেখতে পাবে। বন্ধ থাকলে অনুরোধ গ্রহণের পরই নম্বর দেখা যাবে।`,
                      `When on, everyone sees your number ${data.accountPhone}. When off, it shows only after you accept a request.`,
                    )
                  : x(
                      "অ্যাকাউন্টে ফোন নম্বর নেই। প্রোফাইল সেটিংস থেকে নম্বর যোগ করুন।",
                      "No phone number on your account. Add one in profile settings.",
                    )
              }
              on={contactPublic}
              ariaLabel={x("যোগাযোগ খোলা", "Contact public")}
              onChange={setContactPublic}
            />
            <ToggleRow
              icon="CalendarCheck"
              label={x("এখন নতুন টিউশন নিচ্ছি", "Taking new tuition now")}
              hint={x(
                "বন্ধ থাকলে প্রোফাইলে ব্যস্ত দেখাবে, তবে প্রোফাইল সবাই দেখতে পাবে।",
                "When off, your profile shows as busy, but everyone can still see it.",
              )}
              on={available}
              ariaLabel={x("উপলব্ধতা", "Availability")}
              onChange={setAvailable}
            />
            <ToggleRow
              icon="Eye"
              label={x("প্রোফাইল সবার জন্য চালু", "Profile visible to everyone")}
              hint={x(
                "বন্ধ করলে প্রোফাইল পুরোপুরি লুকিয়ে যাবে: তালিকা, খোঁজ আর matching এ আসবে না, কেউ যোগাযোগও করতে পারবে না। এটি উপলব্ধতা থেকে আলাদা।",
                "Turn off to hide your profile completely: it leaves the list, search and matching, and nobody can contact you. This is separate from availability.",
              )}
              on={isPublic}
              ariaLabel={x("প্রোফাইল দৃশ্যমানতা", "Profile visibility")}
              onChange={setIsPublic}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Btn st={save.isPending ? "disabled" : "default"} onClick={() => (sensitiveChanged.length > 0 ? setConfirmSensitive(true) : save.mutate(false))}>
              {save.isPending ? x("সেভ হচ্ছে…", "Saving…") : x("প্রোফাইল সেভ করুন", "Save profile")}
            </Btn>
            {profile && (
              <Btn v="secondary" onClick={() => setEditing(false)}>
                {x("ক্যানসেল", "Cancel")}
              </Btn>
            )}
          </div>
          {confirmSensitive && (
            <Modal
            overlay
              title={x("প্রোফাইল আবার যাচাইয়ে যাবে", "Profile goes back to review")}
              onClose={() => setConfirmSensitive(false)}
              foot={
                <span className="flex gap-2 flex-wrap">
                  <Btn v="secondary" onClick={() => setConfirmSensitive(false)}>
                    {x("ক্যানসেল", "Cancel")}
                  </Btn>
                  <Btn st={save.isPending ? "disabled" : "default"} onClick={() => save.mutate(true)}>
                    {x("বুঝেছি, সেভ করুন", "I understand, save")}
                  </Btn>
                </span>
              }
            >
              <p className="text-[14.5px] leading-relaxed">
                {x(
                  `আপনি ${sensitiveChanged.join(", ")} বদলেছেন। সেভ করলে যাচাইকৃত চিহ্ন উঠে যাবে এবং অ্যাডমিন আবার অনুমোদন না করা পর্যন্ত প্রোফাইল public এ দেখা যাবে না।`,
                  `You changed ${sensitiveChanged.join(", ")}. Saving removes the verified mark and hides your profile from the public until an admin approves it again.`,
                )}
              </p>
            </Modal>
          )}
        </section>
      )}

      {profile && !profile.verified && (
        <section className="bg-surface border border-line rounded-lg p-4 grid gap-3">
          <div className="grid gap-1">
            <h2 className="font-bold text-[17px]">
              {x("যাচাইয়ের কাগজ (শুধু অ্যাডমিনের জন্য)", "Verification documents (admin only)")}
            </h2>
            <p className="text-[14px] text-muted leading-relaxed">
              {x(
                "এটি উপরের নিজের ছবি থেকে সম্পূর্ণ আলাদা। ১টি বা ২টি কাগজ দিন: student ID card, academic certificate বা marksheet, অথবা চাইলে NID। NID দেওয়া বাধ্যতামূলক নয়। কাগজ public profile এ কখনো দেখানো হবে না, শুধু অ্যাডমিন দেখতে পাবেন। সিদ্ধান্তের পর আপলোড করা ছবি ও Drive লিংক আমাদের কাছ থেকে মুছে ফেলা হবে, শুধু যাচাইকৃত চিহ্ন থাকবে। Drive এর আসল ফাইল আপনার Drive এই থাকবে, চাইলে সিদ্ধান্তের পর সেটি private করে ফেলুন।",
                "This is completely separate from your own photo above. Give 1 or 2 documents: a student ID card, an academic certificate or marksheet, or an NID if you choose. An NID is not required. Documents never show on your public profile; only admins can view them. After the decision, uploaded images and Drive links are deleted from our side and only the verified mark stays. The original Drive file stays in your Drive; make it private after the decision if you wish.",
              )}
            </p>
          </div>
          {profile.hasVerificationDoc && (
            <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[14px] text-warn">
              {x(
                `${n(profile.verificationDocCount || 1)}টি কাগজ জমা হয়েছে, অ্যাডমিনের সিদ্ধান্তের অপেক্ষায়। নতুন করে জমা দিলে আগের কাগজ বদলে যাবে।`,
                `${profile.verificationDocCount || 1} document(s) submitted, waiting for the admin decision. Submitting again replaces the previous documents.`,
              )}
            </p>
          )}
          {profile.verificationRejectReason && (
            <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[14px] text-bad">
              {x("আগের সিদ্ধান্ত: ", "Previous decision: ")}
              {profile.verificationRejectReason}
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {[0, 1].map((i) => (
              <section
                key={i}
                className="grid content-start gap-3 rounded-lg border border-line bg-surface2 p-3"
              >
                <h3 className="font-bold text-[15px]">
                  {i === 0
                    ? x("কাগজ ১", "Document 1")
                    : x("কাগজ ২ (ঐচ্ছিক)", "Document 2 (optional)")}
                </h3>
                <p className="text-[13px] text-muted leading-relaxed">
                  {x(
                    "হয় ছবি আপলোড করুন, নয়তো public Drive লিংক দিন। যেকোনো একটি।",
                    "Either upload a photo or give a public Drive link. Just one of the two.",
                  )}
                </p>
                {docPreviews[i] && (
                  <FramedImage
                    src={docPreviews[i] as string}
                    alt={x(`কাগজ ${n(i + 1)} এর preview`, `Preview of document ${i + 1}`)}
                    sizes="(max-width: 768px) 100vw, 480px"
                    className="rounded-lg border border-line"
                  />
                )}
                <span className="flex flex-wrap items-center gap-2">
                  <UploadButton
                    label={
                      docFiles[i]
                        ? x(`কাগজ ${n(i + 1)} বদলান`, `Change document ${i + 1}`)
                        : x(`কাগজ ${n(i + 1)} আপলোড করুন`, `Upload document ${i + 1}`)
                    }
                    ariaLabel={x(`যাচাইয়ের কাগজ ${n(i + 1)} আপলোড`, `Upload verification document ${i + 1}`)}
                    onFile={(f) => setDocFileAt(i, f)}
                  />
                  {docFiles[i] && (
                    <Btn size="sm" v="secondary" icon="Trash2" onClick={() => setDocFileAt(i, undefined)}>
                      {x("সরান", "Remove")}
                    </Btn>
                  )}
                </span>
                {docFiles[i] && (
                  <span className="text-[13px] text-muted break-all">
                    {docFiles[i]?.name}
                  </span>
                )}
                <span className="flex items-center gap-2 text-[13px] text-muted">
                  <span className="h-px flex-1 bg-line" />
                  {x("অথবা", "or")}
                  <span className="h-px flex-1 bg-line" />
                </span>
                <Field
                  label={x(
                    `কাগজ ${n(i + 1)} এর Google Drive লিংক (public) · ${n(docDrives[i].length)}/${n(500)}`,
                    `Google Drive link for document ${i + 1} (public) · ${docDrives[i].length}/500`,
                  )}
                  hint={x(
                    "Drive এ ফাইলটি public করে share লিংক দিন। শুধু অ্যাডমিন এই লিংক দেখতে পাবেন।",
                    "Make the file public in Drive and give the share link. Only admins see this link.",
                  )}
                >
                  <input
                    className={inputCls}
                    maxLength={500}
                    value={docDrives[i]}
                    onChange={(e) => setDocDriveAt(i, e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                  />
                </Field>
              </section>
            ))}
          </div>
          <span>
            <Btn
              st={submitDoc.isPending || !hasDocInput ? "disabled" : "default"}
              onClick={() => submitDoc.mutate()}
            >
              {submitDoc.isPending
                ? x("জমা হচ্ছে…", "Submitting…")
                : x("যাচাইয়ের কাগজ জমা দিন", "Submit verification documents")}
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
                <Field label={`TrxID · ${n(trxId.length)}/${n(20)}`}>
                  <input
                    className={`${inputCls} font-mono uppercase`}
                    value={trxId}
                    maxLength={20}
                    onChange={(e) => setTrxId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                    placeholder="9H4K2LMQ1A"
                    autoComplete="off"
                  />
                </Field>
                <Field label={x("কত টাকা পাঠিয়েছেন", "Amount paid")}>
                  <input
                    className={inputCls}
                    inputMode="numeric"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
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
