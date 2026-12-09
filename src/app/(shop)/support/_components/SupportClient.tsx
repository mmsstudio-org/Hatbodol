// HatBodol — support page (payment verify flow).
// Two columns on desktop: the payment + verify form on the left,
// motivational info cards on the right. Stacked on mobile. No cost
// meter, no TrxID, no real payment-gateway verification anywhere:
// the page shows the admin-configured payment methods first, then
// the how-to-pay instructions, then a verify section where the
// donor enters the amount and chooses whether to share their name
// and amount. Sharing a name needs a signed-in account; the saved
// name is the account name, never free text. The public donor list
// below is real data from GET /api/donations, 10 per page, and
// respects each donor's share choices. Nothing here invents
// statistics, donor names or amounts.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import { isValidTiptapDoc } from "@/lib/blog";
import { BlogContent } from "@/components/blog/BlogContent";
import { Btn, Chip, Icon, LinkBtn } from "@/components/ui";
import { Pagination } from "@/components/ui/pagination";

interface SupportInfo {
  paymentBn: string | null;
  paymentEn: string | null;
  verifyNoteBn: string | null;
  verifyNoteEn: string | null;
  methods: { label: string; number: string; name: string | null }[];
}

interface Donor {
  id: string;
  name: string | null;
  amount: number | null;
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

/** Two-option segmented choice (never a checkbox). */
function Segmented({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: boolean; label: string }[];
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[13px] font-medium">{label}</span>
      <div
        role="group"
        className="flex rounded-lg border border-line bg-surface2 p-1 gap-1"
      >
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`flex-1 min-h-11 px-2 rounded-[6px] text-[14px] font-medium leading-snug cursor-pointer ${
              value === o.value
                ? "bg-accent text-accent-c"
                : "text-ink hover:bg-surface"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SupportClient() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const { data: session, status: sessionStatus } = useSession();
  const { data: info } = useQuery({
    queryKey: ["support-info"],
    queryFn: () => apiGet<SupportInfo>("/api/support-info").catch(() => null),
  });
  const [page, setPage] = useState(1);
  const { data: donorsData, isFetching: loadingDonors } = useQuery({
    queryKey: ["donors", page],
    queryFn: () =>
      apiGet<DonorsPage>(`/api/donations?page=${page}`).catch(() => null),
  });
  const donors = donorsData?.donors ?? [];
  const totalPages = donorsData?.totalPages ?? 1;
  const totalDonors = donorsData?.total ?? 0;

  const [amount, setAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [shareName, setShareName] = useState(true);
  const [shareAmount, setShareAmount] = useState(true);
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

  const finalAmount = customAmount.trim() ? Number(customAmount) : amount;

  // The name saved and shown is the account name, never free text.
  const accountName =
    (session?.user as { firstName?: string | null } | undefined)
      ?.firstName ||
    session?.user?.name ||
    null;
  const loginRequired = shareName && sessionStatus === "unauthenticated";

  const verifyMutation = useMutation({
    mutationFn: (body: {
      amount: number;
      shareName: boolean;
      shareAmount: boolean;
    }) =>
      apiSend("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      setAmount(null);
      setCustomAmount("");
      setShareName(true);
      setShareAmount(true);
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
    if (
      finalAmount === null ||
      !Number.isInteger(finalAmount) ||
      finalAmount < 1 ||
      finalAmount > 100000
    ) {
      setError(
        x(
          "অনুদানের পরিমাণ দিন (১ থেকে ১,০০,০০০ টাকার মধ্যে)।",
          "Enter the donated amount (between ৳1 and ৳100,000).",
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
      amount: finalAmount,
      shareName,
      shareAmount,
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
            </div>
          </div>

          {/* Payment verify: amount is required; the donor chooses
              whether to share their name and amount. Sharing a name
              needs a signed-in account, and the account name is
              what gets saved. No real payment-gateway check happens
              here; the record is saved for the public list. */}
          <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
            <div>
              <b className="text-[15px]">
                {x("অনুদান দিয়ে থাকলে ভেরিফাই করুন", "Verify your payment")}
              </b>
              <p className="text-[13px] text-muted mt-1 leading-relaxed">
                {x(
                  "পেমেন্ট পাঠিয়ে থাকলে পরিমাণ লিখে ভেরিফাই করুন। নাম ও পরিমাণ প্রকাশ করবেন কি না, সেটা আপনার ইচ্ছা।",
                  "If you have sent the payment, enter the amount and verify it. Whether your name and amount appear publicly is up to you.",
                )}
              </p>
            </div>

            <div>
              <p className="text-[13px] font-medium mb-2">
                {x("পরিমাণ (আবশ্যক)", "Amount (required)")}
              </p>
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
                  onChange={(e) =>
                    setCustomAmount(e.target.value.replace(/[^0-9]/g, ""))
                  }
                  placeholder={x("অন্য পরিমাণ", "Other amount")}
                  inputMode="numeric"
                  className="h-10 w-32 px-3 rounded-full bg-surface border border-line outline-none text-[14px] focus:border-accent"
                />
              </div>
            </div>

            <Segmented
              label={x("নাম প্রকাশ", "Name sharing")}
              value={shareName}
              onChange={setShareName}
              options={[
                {
                  value: true,
                  label: x("আমি নাম জানাতে ইচ্ছুক", "I want to share my name"),
                },
                {
                  value: false,
                  label: x("নাম জানাতে অনিচ্ছুক", "I prefer to stay anonymous"),
                },
              ]}
            />

            {shareName && session?.user?.id && accountName ? (
              <p className="text-[13px] text-muted">
                {x("নাম হিসেবে দেখাবে", "It will show as")}:{" "}
                <b className="text-ink">{accountName}</b>
              </p>
            ) : null}

            {loginRequired ? (
              <div className="rounded-lg bg-surface2 border border-line px-4 py-3 grid gap-2">
                <p className="text-[14px] leading-relaxed">
                  {x(
                    "নাম জানাতে চাইলে প্রথমে লগইন করুন। লগইন ছাড়া নাম ছাড়াই ভেরিফাই করা যাবে।",
                    "To share your name, please sign in first. Without signing in you can still verify anonymously.",
                  )}
                </p>
                <LinkBtn href="/login?next=/support" v="secondary" size="sm">
                  {x("লগইন করুন", "Sign in")}
                </LinkBtn>
              </div>
            ) : null}

            <Segmented
              label={x("পরিমাণ প্রকাশ", "Amount sharing")}
              value={shareAmount}
              onChange={setShareAmount}
              options={[
                {
                  value: true,
                  label: x("পরিমাণ দেখানো হোক", "Show the amount"),
                },
                {
                  value: false,
                  label: x("পরিমাণ লুকানো থাকুক", "Keep the amount hidden"),
                },
              ]}
            />

            {error && (
              <p className="px-4 py-3 rounded-lg bg-bad-s border border-bad/40 text-[14px]">
                {error}
              </p>
            )}

            <Btn
              full
              st={submitting || loginRequired ? "disabled" : "default"}
              onClick={() => void verify()}
            >
              {submitting
                ? x("ভেরিফাই হচ্ছে…", "Verifying…")
                : x("পেমেন্ট ভেরিফাই করুন", "Verify payment")}
            </Btn>

            {verifyNote ? (
              <p className="text-[13px] text-muted leading-relaxed whitespace-pre-line">
                {verifyNote}
              </p>
            ) : null}
          </div>

          {/* Public donor list: real records only, 10 per page. */}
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
            <Pagination
              page={page}
              totalPages={totalPages}
              total={totalDonors}
              perPage={10}
              onChange={setPage}
            />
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
