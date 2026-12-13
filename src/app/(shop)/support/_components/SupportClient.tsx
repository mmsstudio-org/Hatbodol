// HatBodol — support page (TrxID payment verify flow).
// Two columns on desktop: the payment + verify form on the left,
// motivational info cards on the right. Stacked on mobile. No cost
// meter. The page shows the admin-configured payment methods
// first, then the how-to-pay instructions, then a verify section.
// The donor always enters the TrxID and the amount paid. Strict
// flow: the backend saves a record only after the payment
// verification API confirms success; when verification cannot
// run the form shows a neutral try-again notice, submit stays
// disabled and nothing is saved. One name-sharing toggle
// decides whether the
// account name appears on the public list; sharing a name needs a
// signed-in account, and the saved name is the account name, never
// free text. The donor's email is never public. The public donor
// list below is real data from GET /api/donations, 10 per page.
// Nothing here invents statistics or donor names.

"use client";

import { toast } from "react-toastify";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import { isValidTiptapDoc } from "@/lib/blog";
import { BlogContent } from "@/components/blog/BlogContent";
import { trackEvent } from "@/lib/analytics";
import {
  Btn,
  Empty,
  Icon,
  LinkBtn,
  SkeletonBlock,
  SkeletonList,
  SkeletonText,
  Switch,
} from "@/components/ui";
import { Pagination } from "@/components/ui/pagination";

interface SupportInfo {
  paymentBn: string | null;
  paymentEn: string | null;
  verifyNoteBn: string | null;
  verifyNoteEn: string | null;
  paymentVerificationAvailable: boolean;
  methods: { label: string; number: string; name: string | null }[];
}

interface Donor {
  id: string;
  name: string | null;
  createdAt: string;
}

interface DonorsPage {
  donors: Donor[];
  page: number;
  totalPages: number;
  total: number;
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

/** Shared card header: icon chip + title + subtitle. */
function SectionHead({
  icon,
  title,
  sub,
}: {
  icon: string;
  title: string;
  sub: string;
}) {
  return (
    <div className="flex items-center gap-2.5 px-4 pt-4 pb-3 border-b border-line">
      <span className="w-10 h-10 rounded-lg bg-accent-s text-accent grid place-items-center shrink-0">
        <Icon n={icon} s={20} />
      </span>
      <div className="min-w-0">
        <b className="text-[15px] block">{title}</b>
        <span className="text-[12.5px] text-muted block leading-snug">{sub}</span>
      </div>
    </div>
  );
}

export default function SupportClient() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const { data: session, status: sessionStatus } = useSession();
  const {
    data: info,
    isPending: infoLoading,
    isError: infoError,
    refetch: refetchInfo,
  } = useQuery({
    queryKey: ["support-info"],
    queryFn: () => apiGet<SupportInfo>("/api/support-info"),
  });
  const [page, setPage] = useState(1);
  const {
    data: donorsData,
    isFetching: loadingDonors,
    isError: donorsError,
    refetch: refetchDonors,
  } = useQuery({
    queryKey: ["donors", page],
    queryFn: () => apiGet<DonorsPage>(`/api/donations?page=${page}`),
  });
  const donors = donorsData?.donors ?? [];
  const totalPages = donorsData?.totalPages ?? 1;
  const totalDonors = donorsData?.total ?? 0;

  const [trxId, setTrxId] = useState("");
  const [amount, setAmount] = useState("");
  const [shareName, setShareName] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const supportViewFired = useRef(false);
  useEffect(() => {
    if (supportViewFired.current) return;
    supportViewFired.current = true;
    trackEvent("support_view", { page_path: "/support" });
  }, []);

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

  // The name saved and shown is the account name, never free text.
  const accountName =
    (session?.user as { firstName?: string | null } | undefined)
      ?.firstName ||
    session?.user?.name ||
    null;
  const loginRequired = shareName && sessionStatus === "unauthenticated";
  const verificationAvailable =
    info?.paymentVerificationAvailable === true;

  const verifyMutation = useMutation({
    mutationFn: (body: { trxId: string; amount: number; shareName: boolean }) =>
      apiSend("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: (_data, variables) => {
      trackEvent("donation_verified", {
        value: variables.amount,
        currency: "BDT",
        share_name: variables.shareName,
      });
      setTrxId("");
      setAmount("");
      setShareName(true);
      setPage(1);
      toast.success(
        x(
          "ধন্যবাদ! আপনার অনুদান তালিকায় যোগ হয়েছে।",
          "Thank you! Your donation has been added to the list.",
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
  const submitting = verifyMutation.isPending;

  const verify = () => {
    setError(null);
    if (!verificationAvailable) {
      setError(
        x(
          "এই মুহূর্তে অনলাইন ভেরিফিকেশন সম্পন্ন করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
          "Online verification could not be completed right now. Please try again after a while.",
        ),
      );
      return;
    }
    const cleanTrxId = trxId.replace(/\s+/g, "").toUpperCase();
    if (cleanTrxId.length < 6) {
      setError(
        x(
          "TrxID দিন (কমপক্ষে ৬ অক্ষর)।",
          "Enter the TrxID (at least 6 characters).",
        ),
      );
      return;
    }
    const parsedAmount = Number(amount);
    if (
      !Number.isInteger(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > 1_000_000
    ) {
      setError(
        x(
          "কত টাকা পাঠিয়েছেন তা দিন। পরিমাণ ধনাত্মক সংখ্যা হতে হবে।",
          "Enter how much you paid. The amount must be a positive number.",
        ),
      );
      return;
    }
    if (shareName && !session?.user?.id) {
      setError(
        x(
          "নাম জানাতে চাইলে প্রথমে লগইন করুন।",
          "Please sign in first if you want to share your name.",
        ),
      );
      return;
    }
    verifyMutation.mutate({
      trxId: cleanTrxId,
      amount: parsedAmount,
      shareName,
    });
  };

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
  // The instructions are stored as Tiptap JSON (rich text).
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
  const verifyNote = info
    ? lang === "bn"
      ? info.verifyNoteBn ?? info.verifyNoteEn
      : info.verifyNoteEn ?? info.verifyNoteBn
    : null;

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

          {/* Payment methods first, then the how-to-pay instructions,
              exactly as the admin set them. */}
          <section className="bg-surface border border-line rounded-lg overflow-hidden">
            <SectionHead
              icon="HandCoins"
              title={x("কীভাবে অনুদান দেবেন", "How to donate")}
              sub={x("নিচের যেকোনো মাধ্যমে পাঠিয়ে দিলেই হবে", "Send through any method below")}
            />
            <div className="p-4 grid gap-3">
              {infoError ? (
                <Empty
                  icon="TriangleAlert"
                  title={x("পেমেন্ট তথ্য লোড হয়নি", "Payment information did not load")}
                  text={x("আবার চেষ্টা করুন।", "Please try again.")}
                  action={
                    <Btn size="sm" v="secondary" onClick={() => void refetchInfo()}>
                      {x("আবার চেষ্টা", "Retry")}
                    </Btn>
                  }
                />
              ) : infoLoading ? (
                <div className="grid gap-2" aria-busy="true" aria-label={x("পেমেন্ট তথ্য লোড হচ্ছে", "Loading payment information")}>
                  {[0, 1].map((i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg border border-line bg-surface2 px-3 py-2.5"
                      aria-hidden
                    >
                      <SkeletonBlock className="h-7 w-20 rounded-full" />
                      <div className="grid flex-1 gap-2">
                        <SkeletonBlock className="h-4 w-40" />
                        <SkeletonBlock className="h-3.5 w-28" />
                      </div>
                      <SkeletonBlock className="h-9 w-20 rounded-md" />
                    </div>
                  ))}
                </div>
              ) : methods.length > 0 ? (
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
              {infoLoading ? (
                <div aria-hidden>
                  <SkeletonText lines={3} />
                </div>
              ) : paymentDoc ? (
                <div className="blog-article text-[14px] text-muted leading-relaxed">
                  <BlogContent content={paymentDoc} />
                </div>
              ) : paymentText ? (
                <p className="text-muted leading-relaxed whitespace-pre-line text-[14px]">
                  {paymentText}
                </p>
              ) : infoError ? null : methods.length > 0 ? (
                <p className="text-muted leading-relaxed text-[14px]">
                  {x(
                    "উপরের যেকোনো নম্বরে পাঠিয়ে দিলেই হবে।",
                    "Just send to one of the numbers above.",
                  )}
                </p>
              ) : (
                <p className="text-muted leading-relaxed text-[14px]">
                  {x(
                    "নম্বর যোগ হলে এখানে দেখা যাবে, তখন অনুদান পাঠানো যাবে।",
                    "Once a number is added it will appear here, and donations can be sent then.",
                  )}
                </p>
              )}
            </div>
          </section>

          {/* Payment verify: TrxID and amount always. Sharing a
              name needs a signed-in account, and the account name
              is what gets saved. Off means fully anonymous. */}
          <section className="bg-surface border border-line rounded-lg overflow-hidden">
            <SectionHead
              icon="BadgeCheck"
              title={x("অনুদান দিয়ে থাকলে ভেরিফাই করুন", "Verify your payment")}
              sub={x(
                "পেমেন্টের TrxID ও কত টাকা পাঠিয়েছেন তা দিন",
                "Enter the TrxID and how much you paid",
              )}
            />
            <div className="p-4 grid gap-4">
              {!infoLoading && !verificationAvailable ? (
                <p className="px-4 py-3 rounded-lg bg-warn-s border border-warn-b text-ink text-[14px] leading-relaxed">
                  {x(
                    "এই মুহূর্তে অনলাইন ভেরিফিকেশন সম্পন্ন করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
                    "Online verification could not be completed right now. Please try again after a while.",
                  )}
                </p>
              ) : null}
              <fieldset
                disabled={!verificationAvailable}
                aria-disabled={!verificationAvailable}
                className={`grid gap-4 border-0 p-0 m-0 min-w-0 ${
                  !verificationAvailable
                    ? "opacity-55 cursor-not-allowed [&_input]:bg-surface2 [&_input]:cursor-not-allowed"
                    : ""
                }`}
              >
              <div className="grid gap-1.5">
                <label
                  htmlFor="support-trxid"
                  className="text-[13px] font-medium"
                >
                  {x("ট্রানজেকশন আইডি (TrxID)", "Transaction ID (TrxID)")}
                </label>
                <input
                  id="support-trxid"
                  value={trxId}
                  onChange={(e) =>
                    setTrxId(e.target.value.replace(/\s+/g, "").toUpperCase())
                  }
                  placeholder="9H4K2LMQ1A"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="h-11 px-3 rounded-lg bg-surface border border-line outline-none font-mono text-[15px] tracking-wide focus:border-accent"
                />
                <p className="text-[12.5px] text-muted leading-relaxed">
                  {x(
                    "পেমেন্টের SMS বা রসিদে থাকা TrxID টি লিখুন।",
                    "Enter the TrxID from your payment SMS or receipt.",
                  )}
                </p>
              </div>

              <div className="grid gap-1.5">
                <label
                  htmlFor="support-amount"
                  className="text-[13px] font-medium"
                >
                  {x("কত টাকা পাঠিয়েছেন", "How much you paid")}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-muted">
                    ৳
                  </span>
                  <input
                    id="support-amount"
                    value={amount}
                    onChange={(e) =>
                      setAmount(e.target.value.replace(/[^0-9]/g, ""))
                    }
                    placeholder={lang === "bn" ? "১০০" : "100"}
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    className="h-11 w-full rounded-lg border border-line bg-surface pl-8 pr-3 text-[15px] outline-none focus:border-accent"
                  />
                </div>
                <p className="text-[12.5px] text-muted leading-relaxed">
                  {x(
                    "যত টাকা পাঠিয়েছেন, ঠিক তত টাকাই লিখুন। পরিমাণটি তালিকায় দেখানো হয় না। নাম বা পরিচয় ছাড়া মোট অনুদানের হিসাবের জন্য Analytics-এ যেতে পারে।",
                    "Enter the exact amount you sent. It never appears on the public list. The amount may go to Analytics for anonymous donation totals, without your name or identity.",
                  )}
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-lg bg-surface2 border border-line px-3 py-3">
                <div className="flex-1 min-w-0">
                  <span className="text-[14px] font-medium block">
                    {x("নাম জানাতে ইচ্ছুক", "I want to share my name")}
                  </span>
                  <span className="text-[12.5px] text-muted leading-relaxed block mt-0.5">
                    {x(
                      "চালু থাকলে আপনার অ্যাকাউন্টের নাম তালিকায় দেখাবে। আপনার ইমেইল কখনো প্রকাশ করা হয় না। বন্ধ থাকলে নাম ছাড়াই ভেরিফাই হবে।",
                      "When on, your account name appears on the list. Your email is never shown. When off, you verify anonymously.",
                    )}
                  </span>
                  {shareName && session?.user?.id && accountName ? (
                    <span className="text-[13px] text-muted block mt-1.5">
                      {x("নাম হিসেবে দেখাবে", "It will show as")}:{" "}
                      <b className="text-ink">{accountName}</b>
                    </span>
                  ) : null}
                </div>
                <Switch on={shareName} onChange={setShareName} />
              </div>

              {loginRequired ? (
                <div className="rounded-lg bg-surface2 border border-line px-4 py-3 grid gap-2">
                  <p className="text-[14px] leading-relaxed">
                    {x(
                      "নাম জানাতে চাইলে প্রথমে লগইন করুন। লগইন ছাড়া টগলটি বন্ধ রেখে নাম ছাড়াই ভেরিফাই করা যাবে।",
                      "To share your name, please sign in first. Without signing in, keep the toggle off to verify anonymously.",
                    )}
                  </p>
                  <LinkBtn href="/login?next=/support" v="secondary" size="sm">
                    {x("লগইন করুন", "Sign in")}
                  </LinkBtn>
                </div>
              ) : null}

              {error && (
                <p className="px-4 py-3 rounded-lg bg-bad-s border border-bad-b text-ink text-[14px]">
                  {error}
                </p>
              )}

              <Btn
                full
                st={
                  submitting || loginRequired || !verificationAvailable
                    ? "disabled"
                    : "default"
                }
                onClick={() => void verify()}
              >
                {submitting
                  ? x("ভেরিফাই হচ্ছে…", "Verifying…")
                  : x("পেমেন্ট ভেরিফাই করুন", "Verify payment")}
              </Btn>

              </fieldset>

              {verifyNote ? (
                <p className="text-[13px] text-muted leading-relaxed whitespace-pre-line">
                  {verifyNote}
                </p>
              ) : null}
            </div>
          </section>

          {/* Public donor list: real records only, 10 per page,
              name and date only. */}
          <section className="bg-surface border border-line rounded-lg overflow-hidden">
            <SectionHead
              icon="Heart"
              title={x("যারা সহায়তা করেছেন", "People who supported us")}
              sub={x("নাম জানিয়েছেন যারা, তাদের তালিকা", "Everyone who chose to share their name")}
            />
            <div className="p-4 grid gap-3">
              {donorsError ? (
                <Empty
                  icon="TriangleAlert"
                  title={x("তালিকা লোড হয়নি", "List did not load")}
                  text={x("আবার চেষ্টা করুন।", "Please try again.")}
                  action={
                    <Btn size="sm" v="secondary" onClick={() => void refetchDonors()}>
                      {x("আবার চেষ্টা", "Retry")}
                    </Btn>
                  }
                />
              ) : loadingDonors && donors.length === 0 ? (
                <SkeletonList
                  rows={3}
                  avatar
                  label={x("সহায়তাকারীদের তালিকা লোড হচ্ছে", "Loading supporters")}
                />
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
                    </li>
                  ))}
                </ul>
              )}
              <Pagination
                page={page}
                totalPages={totalPages}
                total={totalDonors}
                perPage={10}
                onChange={setPage}
              />
            </div>
          </section>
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
