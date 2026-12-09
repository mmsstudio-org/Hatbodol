// HatBodol — support page (Batch 2 Step 8).
// Two columns on desktop: the payment + donor form on the left,
// motivational info cards on the right. Stacked on mobile. No cost
// meter, no TrxID, no verification flow anywhere: the page shows
// the admin-configured payment instructions and the payment numbers
// that are actually set, then an optional donor form (name +
// amount, both optional) and the public donor list. Nothing here
// invents statistics, donor names or amounts; the list is real data
// from GET /api/donations.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import { isValidTiptapDoc } from "@/lib/blog";
import { BlogContent } from "@/components/blog/BlogContent";
import { Btn, Chip, Icon } from "@/components/ui";

interface SupportInfo {
  paymentBn: string | null;
  paymentEn: string | null;
  methods: { label: string; number: string; name: string | null }[];
}

interface Donor {
  id: string;
  name: string | null;
  amount: number | null;
  createdAt: string;
}

function InfoCard({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-2 content-start">
      <span className="w-11 h-11 rounded-lg bg-accent-s text-accent grid place-items-center">
        <Icon n={icon} s={22} />
      </span>
      <div className="font-semibold text-[15px]">{title}</div>
      <p className="text-[14px] text-muted leading-relaxed">{text}</p>
    </div>
  );
}

export default function SupportClient() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const { data: info } = useQuery({
    queryKey: ["support-info"],
    queryFn: () => apiGet<SupportInfo>("/api/support-info").catch(() => null),
  });
  const { data: donorsData, isFetching: loadingDonors } = useQuery({
    queryKey: ["donors"],
    queryFn: () =>
      apiGet<{ donors: Donor[] }>("/api/donations").then((d) => d.donors),
  });
  const donors = donorsData ?? [];

  const [amount, setAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [donorName, setDonorName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const copyNumber = (label: string, value: string) => {
    const done = () => {
      setCopied(label);
      setTimeout(() => setCopied((c) => (c === label ? null : c)), 2000);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).then(done, done);
    } else {
      done();
    }
  };

  const finalAmount = customAmount.trim()
    ? Number(customAmount)
    : amount;

  const submitMutation = useMutation({
    mutationFn: (body: { donorName?: string; amount?: number }) =>
      apiSend("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      setDonorName("");
      setAmount(null);
      setCustomAmount("");
      toast.success(
        x(
          "ধন্যবাদ! আপনার নাম দাতাদের তালিকায় যোগ হয়েছে।",
          "Thank you! Your name has been added to the donor list.",
        ),
      );
      void queryClient.invalidateQueries({ queryKey: ["donors"] });
    },
    onError: (e) => {
      setError(
        e.message || x("জমা হয়নি। আবার চেষ্টা করুন।", "Could not submit. Try again."),
      );
    },
  });
  const submitting = submitMutation.isPending;

  const submit = () => {
    setError(null);
    if (
      finalAmount !== null &&
      (!Number.isInteger(finalAmount) || finalAmount < 1)
    ) {
      setError(x("সঠিক পরিমাণ দিন, অথবা খালি রাখুন।", "Enter a valid amount, or leave it empty."));
      return;
    }
    submitMutation.mutate({
      donorName: donorName.trim() || undefined,
      amount: finalAmount ?? undefined,
    });
  };

  const t = (n: number) => (lang === "bn" ? num(n, "bn") : String(n));
  const when = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const paymentText = info
    ? lang === "bn"
      ? info.paymentBn ?? info.paymentEn
      : info.paymentEn ?? info.paymentBn
    : null;
  // The instructions are stored as Tiptap JSON (rich text). A legacy
  // plain-text value renders as a plain paragraph instead.
  const paymentDoc = (() => {
    if (!paymentText) return null;
    try {
      const parsed: unknown = JSON.parse(paymentText);
      return isValidTiptapDoc(parsed) ? parsed : null;
    } catch {
      return null;
    }
  })();
  const methods = info?.methods ?? [];

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="grid gap-4 content-start">
          <div>
            <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
              {x("হাতবদলকে সহায়তা করুন", "Support HatBodol")}
            </h1>
            <p className="text-[14px] text-muted mt-1 leading-relaxed">
              {x(
                "হাতবদল সম্পূর্ণ বিনামূল্যে, কোনো কমিশন নেই। সার্ভার ও ডোমেইনের খরচ মেটাতে চাইলে স্বেচ্ছায় অনুদান দিতে পারেন। অনুদান দিলে কোনো বাড়তি সুবিধা পাওয়া যায় না।",
                "HatBodol is completely free, with no commission. If you like, you can donate voluntarily towards the server and domain costs. A donation buys no extra benefit.",
              )}
            </p>
          </div>

          {/* Payment instructions + methods, exactly as the admin set them. */}
          <div className="bg-surface border border-line rounded-lg overflow-hidden">
            <div className="flex items-center gap-2.5 px-4 pt-4 pb-3 border-b border-line">
              <span className="w-10 h-10 rounded-lg bg-accent-s text-accent grid place-items-center shrink-0">
                <Icon n="HandCoins" s={20} />
              </span>
              <div>
                <b className="text-[15px] block">
                  {x("কীভাবে অনুদান দেবেন", "How to donate")}
                </b>
                <span className="text-[12.5px] text-muted">
                  {x("নিচের যেকোনো মাধ্যমে পাঠিয়ে দিলেই হবে", "Send through any method below")}
                </span>
              </div>
            </div>
            <div className="p-4 grid gap-3">
              {paymentDoc ? (
                <div className="blog-article text-[14px] text-muted leading-relaxed">
                  <BlogContent content={paymentDoc} />
                </div>
              ) : paymentText ? (
                <p className="text-muted leading-relaxed whitespace-pre-line text-[14px]">
                  {paymentText}
                </p>
              ) : (
                <p className="text-muted leading-relaxed text-[14px]">
                  {x(
                    "নিচের নম্বরে পাঠিয়ে দিলেই হবে।",
                    "Just send to one of the numbers below.",
                  )}
                </p>
              )}
              {methods.length > 0 ? (
                <ul className="grid gap-2">
                  {methods.map((m) => (
                    <li
                      key={m.label}
                      className="flex items-center gap-3 rounded-lg bg-surface2 border border-line px-3 py-2.5"
                    >
                      <span className="rounded-full bg-accent-s text-accent text-[12.5px] font-semibold px-2.5 h-7 grid place-items-center shrink-0">
                        {m.label}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="font-mono font-semibold text-[15px] block truncate">
                          {m.number}
                        </span>
                        {m.name ? (
                          <span className="text-muted text-[12.5px] block truncate">
                            {m.name}
                          </span>
                        ) : null}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyNumber(m.label, m.number)}
                        aria-label={x("নম্বর কপি করুন", "Copy number")}
                        className="h-9 px-3 rounded-[6px] border border-line bg-surface inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-surface2 shrink-0 cursor-pointer"
                      >
                        <Icon n={copied === m.label ? "Check" : "Copy"} s={15} />
                        {copied === m.label
                          ? x("কপি হয়েছে", "Copied")
                          : x("কপি", "Copy")}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-[14px]">
                  {x(
                    "পেমেন্ট নম্বর এখনো নির্ধারণ করা হয়নি। প্রশাসক সাইট সেটিংস থেকে নম্বর দিলে এখানে দেখা যাবে।",
                    "No payment number is set yet. It will appear here once an admin adds it in Site Settings.",
                  )}
                </p>
              )}
            </div>
          </div>

          {/* Optional donor record: name + amount, both optional. */}
          <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
            <div>
              <b className="text-[15px]">
                {x("অনুদান দিয়ে থাকলে জানান (ঐচ্ছিক)", "Let us know if you donated (optional)")}
              </b>
              <p className="text-[13px] text-muted mt-1 leading-relaxed">
                {x(
                  "নাম ও পরিমাণ দুটোই ঐচ্ছিক। শুধু নাম দিলেও হবে, কিছু না দিলেও হবে। আপনার নাম নিচের দাতাদের তালিকায় দেখা যাবে।",
                  "Both name and amount are optional. Just a name is fine, and so is neither. Your name will appear in the donor list below.",
                )}
              </p>
            </div>

            <div>
              <p className="text-[13px] font-medium mb-2">{x("পরিমাণ (ঐচ্ছিক)", "Amount (optional)")}</p>
              <div className="flex gap-2 flex-wrap items-center">
                {[10, 20, 50, 100].map((a) => (
                  <Chip
                    key={a}
                    on={customAmount.trim() === "" && amount === a}
                    onClick={() => {
                      setAmount(amount === a ? null : a);
                      setCustomAmount("");
                    }}
                  >
                    ৳{t(a)}
                  </Chip>
                ))}
                <input
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder={x("অন্য পরিমাণ", "Other amount")}
                  inputMode="numeric"
                  className="h-10 w-32 px-3 rounded-full bg-surface border border-line outline-none text-[14px] focus:border-accent"
                />
              </div>
            </div>

            <label className="grid gap-1">
              <span className="text-[13px] font-medium">
                {x("আপনার নাম (ঐচ্ছিক)", "Your name (optional)")}
              </span>
              <input
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder={x("নাম না দিলে “নাম প্রকাশে অনিচ্ছুক” দেখাবে", "Leave empty to appear as anonymous")}
                className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </label>

            {error && (
              <p className="px-4 py-3 rounded-lg bg-bad-s border border-bad/40 text-[14px]">
                {error}
              </p>
            )}

            <Btn full st={submitting ? "disabled" : "default"} onClick={() => void submit()}>
              {submitting ? x("জমা হচ্ছে…", "Submitting…") : x("তালিকায় নাম যোগ করুন", "Add my name to the list")}
            </Btn>
          </div>

          {/* Public donor list: real records only. */}
          <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
            <b className="text-[15px]">{x("যারা সহায়তা করেছেন", "People who supported us")}</b>
            {loadingDonors && donors.length === 0 ? (
              <p className="text-[14px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>
            ) : donors.length === 0 ? (
              <p className="text-[14px] text-muted">
                {x(
                  "এখনো কেউ নাম জানাননি। প্রথম নামটি আপনার হতে পারে।",
                  "Nobody has shared their name yet. The first one could be yours.",
                )}
              </p>
            ) : (
              <ul className="grid gap-2">
                {donors.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-2 border-b border-dashed border-line pb-2 last:border-0 last:pb-0"
                  >
                    <span className="min-w-0">
                      <span className="font-medium text-[14px] block truncate">
                        {d.name ?? x("নাম প্রকাশে অনিচ্ছুক", "Anonymous")}
                      </span>
                      <span className="text-[12px] text-muted">{when(d.createdAt)}</span>
                    </span>
                    <span className="font-serif font-bold text-[15px] shrink-0">
                      {d.amount !== null
                        ? `৳${t(d.amount)}`
                        : x("পরিমাণ জানানো হয়নি", "Amount not shared")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right column on desktop: motivational info, no invented numbers. */}
        <aside className="grid gap-4 content-start">
          <InfoCard
            icon="Heart"
            title={x("ছাত্রছাত্রীদের পাশে ছাত্রছাত্রী", "Students beside students")}
            text={x(
              "একজনের পড়া শেষ হওয়া বই আরেকজনের পড়া শুরু হওয়ার বই। হাতবদল সেই হাত বদলের জায়গাটা ধরে রাখে, যাতে ভালো বই ফেলে না থেকে নতুন হাতে পৌঁছে যায়।",
              "One student's finished book is another student's next book. HatBodol keeps that handover going, so good books reach new hands instead of gathering dust.",
            )}
          />
          <InfoCard
            icon="BookOpen"
            title={x("বই হাত বদলায়, খরচ নয়", "Books change hands, not costs")}
            text={x(
              "এখানে বই কেনাবেচায় কোনো কমিশন নেই, কোনো লুকানো চার্জ নেই। প্ল্যাটফর্মটা ফ্রি, আর ফ্রি রাখার জন্যই স্বেচ্ছায় সহায়তা চাওয়া হয়।",
              "There is no commission and no hidden charge on buying or selling books here. The platform is free, and voluntary support is what keeps it free.",
            )}
          />
          <InfoCard
            icon="HandCoins"
            title={x("ছোট সহায়তা, বড় ভরসা", "Small support, real backing")}
            text={x(
              "অনুদান সম্পূর্ণ স্বেচ্ছায়, আর যেকোনো পরিমাণই যথেষ্ট। কেউ বেশি দিলে বাড়তি সুবিধা পায় না, কেউ কম দিলেও কম মর্যাদা পায় না।",
              "Every donation is fully voluntary, and any amount counts. Nobody gets extra benefits for giving more, and nobody is worth less for giving little.",
            )}
          />
          <InfoCard
            icon="ShieldCheck"
            title={x("খোলা তালিকা, পরিষ্কার হিসাব", "An open list, a clear record")}
            text={x(
              "যারা নাম জানিয়েছেন, তাদের নাম এই পাতায় সবার জন্য খোলা থাকে। সহায়তা দেওয়া আর জানানো, দুটোই আপনার ইচ্ছার ওপর।",
              "Everyone who shares their name appears openly on this page. Giving, and letting others know, are both entirely up to you.",
            )}
          />
        </aside>
      </div>
    </div>
  );
}
