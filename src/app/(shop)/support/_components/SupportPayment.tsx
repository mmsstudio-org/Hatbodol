// HatBodol — support page payment and verify sections.

"use client";

import { BlogContent } from "@/components/blog/BlogContent";
import {
  Btn, Empty, Icon, LinkBtn, SkeletonBlock, Taka, SkeletonText, Switch,
} from "@/components/ui";
import { SectionHead } from "./support-shared";
import type { useSupport } from "./useSupport";

type Support = ReturnType<typeof useSupport>;

export function PaymentSection({ s }: { s: Support }) {
  const {
    x, infoError, refetchInfo, infoLoading, methods,
    copied, copyNumber, paymentDoc, paymentText,
  } = s;
  return (
    <>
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
    </>
  );
}

export function VerifySection({ s }: { s: Support }) {
  const {
    x, lang, session, infoLoading, verificationAvailable,
    trxId, setTrxId, amount, setAmount, shareName, setShareName,
    accountName, loginRequired, error, submitting, verify, verifyNote,
  } = s;
  return (
    <>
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
          <Taka />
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
    </>
  );
}

