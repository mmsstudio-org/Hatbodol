// My tutor-wanted posts: create (review first), edit/resubmit,
// close/reopen, applications accept/reject with contact reveal,
// matching tutors per post.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { num, useLang, useT2 } from "@/lib/i18n";
import { apiGet, apiSend, isUnauthorized } from "@/lib/api";
import SignInRequired from "@/components/auth/SignInRequired";
import { TUTOR_CLASSES, TUTOR_SUBJECTS } from "@/lib/tutors-shared";
import {
  Banner,
  Btn,
  Chip,
  Empty,
  Field,
  NativeSelect,
  SkeletonList,
} from "@/components/ui";
import {
  ContactPhone,
  GuardianCard,
  SalaryField,
  ToggleRow,
  TutorCard,
  TutorStatusBadge,
  type GuardianCardData,
  type TutorCardData,
} from "@/components/tutors/tutor-ui";

interface MyPost extends GuardianCardData {
  applications: {
    id: string;
    note: string;
    status: string;
    createdAt: string;
    tutor: TutorCardData;
  }[];
  matches: TutorCardData[];
}

interface AreaOpt { id: string; nameBn: string; nameEn: string }

export default function GuardianDashboard() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  const queryClient = useQueryClient();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["guardian-me"],
    queryFn: () => apiGet<{ posts: MyPost[] }>("/api/guardian-requests/me"),
  });
  const { data: siteInfo } = useQuery({
    queryKey: ["site-info"],
    queryFn: () =>
      apiGet<{ emailNotificationsEnabled?: boolean }>("/api/site-info").catch(
        () => null,
      ),
  });
  const { data: areasData } = useQuery({
    queryKey: ["areas"],
    queryFn: () => apiGet<{ areas: AreaOpt[] }>("/api/areas").then((d) => (Array.isArray(d?.areas) ? d.areas : [])),
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [classLevel, setClassLevel] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [areaId, setAreaId] = useState("");
  const [online, setOnline] = useState(false);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [days, setDays] = useState("3");
  const [note, setNote] = useState("");

  const resetForm = () => {
    setEditingId(null);
    setClassLevel("");
    setSubjects([]);
    setAreaId("");
    setOnline(false);
    setSalaryMin("");
    setSalaryMax("");
    setDays("3");
    setNote("");
  };
  const startEdit = (post: MyPost) => {
    setEditingId(post.id);
    setClassLevel(post.classLevel);
    setSubjects(post.subjects);
    setAreaId(post.area?.id ?? "");
    setOnline(post.online);
    setSalaryMin(post.salaryMin ? String(post.salaryMin) : "");
    setSalaryMax(post.salaryMax ? String(post.salaryMax) : "");
    setDays(String(post.daysPerWeek));
    setNote(post.note);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const payload = () => ({
    classLevel,
    subjects,
    areaId: areaId || null,
    online,
    salaryMin: Number(salaryMin) || 0,
    salaryMax: Number(salaryMax) || 0,
    daysPerWeek: Number(days) || 3,
    note,
  });

  const save = useMutation({
    mutationFn: () =>
      editingId
        ? apiSend(`/api/guardian-requests/${editingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload()),
          })
        : apiSend("/api/guardian-requests", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload()),
          }),
    onSuccess: () => {
      toast.success(
        x(
          "পোস্ট পর্যালোচনায় পাঠানো হয়েছে। অনুমোদনের পর প্রকাশিত হবে।",
          "Post sent for review. It goes public after approval.",
        ),
      );
      resetForm();
      void queryClient.invalidateQueries({ queryKey: ["guardian-me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const postAction = useMutation({
    mutationFn: (input: { id: string; action: "close" | "reopen" }) =>
      apiSend(`/api/guardian-requests/${input.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: input.action }),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["guardian-me"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const decideApplication = useMutation({
    mutationFn: (input: { id: string; action: "accept" | "reject" }) =>
      apiSend(`/api/tutors/applications/${input.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: input.action }),
      }),
    onSuccess: () => {
      toast.success(x("সিদ্ধান্ত সেভ হয়েছে", "Decision saved"));
      void queryClient.invalidateQueries({ queryKey: ["guardian-me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isPending) {
    return (
      <div className="container py-6">
        <SkeletonList rows={5} label={x("আমার পোস্ট লোড হচ্ছে", "Loading my posts")} />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="container py-10">
        {isUnauthorized(error) ? (
          <SignInRequired
            nextPath="/profile/guardian"
            icon="GraduationCap"
            text={[
              "আমার টিউটর চাওয়া পোস্ট দেখতে সাইন ইন করা থাকতে হবে।",
              "You need to be signed in to see your tutor-wanted posts.",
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

  return (
    <div className="container py-6 grid gap-5">
      <header className="grid gap-1">
        <h1 className="font-serif font-bold text-[26px] md:text-[32px]">
          {x("আমার টিউটর চাওয়া পোস্ট", "My tutor-wanted posts")}
        </h1>
        <p className="text-muted text-[15px]">
          {x(
            siteInfo?.emailNotificationsEnabled
              ? "পোস্ট আগে পর্যালোচনা হবে, অনুমোদনের পর প্রকাশিত হবে। মিলে যাওয়া টিউটরকে নোটিফিকেশন ও নিবন্ধিত ইমেইলে জানানো হবে।"
              : "পোস্ট আগে পর্যালোচনা হবে, অনুমোদনের পর প্রকাশিত হবে। মিলে যাওয়া টিউটরকে নোটিফিকেশন পাঠানো হবে।",
            siteInfo?.emailNotificationsEnabled
              ? "Posts are reviewed first and go public after approval. Matching tutors are notified in-app and by email to their registered address."
              : "Posts are reviewed first and go public after approval. Matching tutors get a notification.",
          )}
        </p>
      </header>

      <section className="bg-surface border border-line rounded-lg p-4 grid gap-4">
        <h2 className="font-bold text-[17px]">
          {editingId
            ? x("পোস্ট সম্পাদনা / আবার পাঠান", "Edit / resubmit post")
            : x("টিউটর চেয়ে পোস্ট করুন", "Post tutor wanted")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={x("ক্লাস", "Class")}>
            <NativeSelect
              value={classLevel}
              onChange={setClassLevel}
              placeholder={x("ক্লাস বেছে নিন", "Choose a class")}
              options={TUTOR_CLASSES.map((c) => ({
                value: c.key,
                label: lang === "bn" ? c.bn : c.en,
              }))}
            />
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
        </div>
        <Field label={x("বিষয়", "Subjects")}>
          <span className="flex flex-wrap gap-2">
            {TUTOR_SUBJECTS.map((s) => (
              <Chip
                key={s.key}
                on={subjects.includes(s.key)}
                onClick={() =>
                  setSubjects(
                    subjects.includes(s.key)
                      ? subjects.filter((k) => k !== s.key)
                      : [...subjects, s.key],
                  )
                }
              >
                {lang === "bn" ? s.bn : s.en}
              </Chip>
            ))}
          </span>
        </Field>
        <ToggleRow
          label={x("অনলাইন টিউশন", "Online tuition")}
          hint={x(
            "Zoom বা Facebook Live এ পড়ালে চালু রাখুন।",
            "Keep on for tuition over Zoom or Facebook Live.",
          )}
          on={online}
          ariaLabel={x("অনলাইন", "Online")}
          onChange={setOnline}
        />
        <Field
          label={x("এলাকা", "Area")}
          hint={
            (Array.isArray(areasData) ? areasData.length : 0) === 0
              ? x("এখনো কোনো এলাকা চালু হয়নি। অনলাইন চালু করে এগিয়ে যান।", "No areas are live yet. Turn on online to continue.")
              : undefined
          }
        >
          <NativeSelect
            value={areaId}
            onChange={setAreaId}
            placeholder={x("এলাকা বেছে নিন", "Choose an area")}
            options={[
              { value: "", label: x("এলাকা বেছে নিন", "Choose an area") },
              ...(Array.isArray(areasData) ? areasData : []).map((a) => ({
                value: a.id,
                label: lang === "bn" ? a.nameBn : a.nameEn,
              })),
            ]}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <SalaryField
            label={x("বেতন, সর্বনিম্ন (টাকা/মাস)", "Salary, minimum (BDT/month)")}
            value={salaryMin}
            onChange={setSalaryMin}
            placeholder="3000"
          />
          <SalaryField
            label={x("বেতন, সর্বোচ্চ (টাকা/মাস)", "Salary, maximum (BDT/month)")}
            value={salaryMax}
            onChange={setSalaryMax}
            placeholder="5000"
          />
        </div>
        <Field
          label={`${x("ছোট নোট", "Short note")} · ${n(note.length)}/${n(200)}`}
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
        {editingId && (
          <Banner t="warn" icon="TriangleAlert" title={x("সম্পাদনায় আবার পর্যালোচনা হবে", "Editing goes back under review")}>
            {x(
              "সেভ করলে পোস্টটি public থেকে লুকিয়ে আবার পর্যালোচনায় যাবে। অনুমোদনের পর তবেই আবার দেখা যাবে।",
              "Saving hides the post from the public and sends it back under review. It shows again only after approval.",
            )}
          </Banner>
        )}
        <span className="flex gap-2 flex-wrap">
          <Btn st={save.isPending ? "disabled" : "default"} onClick={() => save.mutate()}>
            {save.isPending
              ? x("পাঠানো হচ্ছে…", "Sending…")
              : editingId
                ? x("পর্যালোচনায় আবার পাঠান", "Resubmit for review")
                : x("পর্যালোচনায় পাঠান", "Send for review")}
          </Btn>
          {editingId && (
            <Btn v="secondary" onClick={resetForm}>
              {x("ক্যানসেল", "Cancel")}
            </Btn>
          )}
        </span>
      </section>

      {data.posts.length === 0 ? (
        <Empty
          icon="Users"
          title={x("কোনো পোস্ট নেই", "No posts yet")}
          text={x("উপরে প্রথম টিউটর চাওয়া পোস্টটি করুন।", "Create your first tutor-wanted post above.")}
        />
      ) : (
        data.posts.map((post) => (
          <section key={post.id} className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <TutorStatusBadge status={post.status} />
              {post.status === "REJECTED" && post.reviewNote && (
                <span className="text-[14px] text-bad">
                  {x("কারণ: ", "Reason: ")}
                  {post.reviewNote}
                </span>
              )}
              <span className="flex-1" />
              <Btn size="sm" v="secondary" icon="Pencil" onClick={() => startEdit(post)}>
                {post.status === "REJECTED"
                  ? x("ঠিক করে আবার পাঠান", "Fix and resubmit")
                  : x("সম্পাদনা", "Edit")}
              </Btn>
              {post.status !== "CLOSED" ? (
                <Btn size="sm" v="ghost" onClick={() => postAction.mutate({ id: post.id, action: "close" })}>
                  {x("বন্ধ করুন", "Close")}
                </Btn>
              ) : (
                <Btn size="sm" v="secondary" onClick={() => postAction.mutate({ id: post.id, action: "reopen" })}>
                  {x("আবার খুলুন", "Reopen")}
                </Btn>
              )}
              <Link
                href={`/tutors/wanted/${post.id}`}
                className="inline-flex items-center h-11 px-3 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
              >
                {x("পোস্ট দেখুন", "View post")}
              </Link>
            </div>
            <GuardianCard post={post} />
            {post.applications.length > 0 && (
              <div className="grid gap-3">
                <h3 className="font-bold">
                  {x(
                    `আবেদন (${n(post.applications.length)})`,
                    `Applications (${post.applications.length})`,
                  )}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {post.applications.map((a) => (
                    <div key={a.id} className="grid gap-2 content-start">
                      <TutorCard tutor={a.tutor} />
                      {a.note && <p className="text-[14px]">{a.note}</p>}
                      {a.status === "PENDING" ? (
                        <span className="flex gap-2 flex-wrap">
                          <Btn size="sm" onClick={() => decideApplication.mutate({ id: a.id, action: "accept" })}>
                            {x("গ্রহণ করুন", "Accept")}
                          </Btn>
                          <Btn size="sm" v="secondary" onClick={() => decideApplication.mutate({ id: a.id, action: "reject" })}>
                            {x("প্রত্যাখ্যান", "Reject")}
                          </Btn>
                        </span>
                      ) : (
                        <span className="flex items-center gap-2 flex-wrap">
                          <TutorStatusBadge status={a.status === "ACCEPTED" ? "APPROVED" : "REJECTED"} />
                          {a.status === "ACCEPTED" && a.tutor.contactPhone && (
                            <ContactPhone phone={a.tutor.contactPhone} />
                          )}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {post.matches.length > 0 && (
              <div className="grid gap-3">
                <h3 className="font-bold">{x("মিলে যাওয়া টিউটর", "Matching tutors")}</h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {post.matches.map((t) => (
                    <TutorCard key={t.id} tutor={t} />
                  ))}
                </div>
              </div>
            )}
          </section>
        ))
      )}
    </div>
  );
}
