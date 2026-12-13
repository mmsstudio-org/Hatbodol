// HatBodol — push status and admin broadcast (Site Settings).
// Shows whether Firebase push is configured (booleans only, never
// secret values) and sends an announcement to the all_users topic
// after a confirmation. Permission is site_settings.technical,
// enforced by the API, with the TOTP sensitive window on send.

"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Badge, Btn, Icon, SkeletonInline } from "@/components/ui";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  MAX_BROADCAST_BODY_LENGTH,
  MAX_BROADCAST_LINK_LENGTH,
  MAX_BROADCAST_TITLE_LENGTH,
  validateBroadcast,
} from "@/lib/push-shared";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";

interface PushAdminStatus {
  serverConfigured: boolean;
  clientConfigured: boolean;
  topic: string;
  tokenCount: number;
  missingClientEnv?: string[];
  missingServerEnv?: string[];
  projectIdMatch?: boolean | null;
  privateKey?: {
    present: boolean;
    beginsWithHeader: boolean;
    endsWithFooter: boolean;
    wrappedInQuotes: boolean;
  };
  linkScheme?: string;
  adminInitError?: string | null;
}

export default function PushBroadcastCard({
  onNeedTwoFactor,
}: {
  onNeedTwoFactor: (retry: () => void) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const [status, setStatus] = useState<PushAdminStatus | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/push/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (cancelled) return;
        if (d) setStatus(d as PushAdminStatus);
        else setStatusFailed(true);
      })
      .catch(() => {
        if (!cancelled) setStatusFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const configured = status?.serverConfigured && status?.clientConfigured;

  const send = () => {
    const validated = validateBroadcast({ title, body, link });
    if ("error" in validated) {
      toast.error(validated.error);
      return;
    }
    setSending(true);
    setResult(null);
    fetch("/api/admin/push/broadcast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validated.value),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          onNeedTwoFactor(() => send());
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
          code?: string;
          deviceCount?: number;
        } | null;
        if (!res.ok)
          throw new Error(
            `${d?.error ?? "Broadcast failed"}${d?.code ? ` (${d.code})` : ""}`,
          );
        setConfirming(false);
        setTitle("");
        setBody("");
        setLink("");
        setResult(
          x(
            `ব্রডকাস্ট পাঠানো হয়েছে। নিবন্ধিত ডিভাইস: ${num(d?.deviceCount ?? 0, lang)}`,
            `Broadcast sent. Registered devices: ${d?.deviceCount ?? 0}`,
          ),
        );
        toast.success(x("ব্রডকাস্ট পাঠানো হয়েছে।", "Broadcast sent."));
      })
      .catch((e: unknown) => {
        const message =
          e instanceof Error
            ? e.message
            : x("ব্রডকাস্ট পাঠানো যায়নি।", "Broadcast could not be sent.");
        setResult(message);
        toast.error(message);
      })
      .finally(() => setSending(false));
  };

  return (
    <div className="grid gap-3">
      {status === null && !statusFailed ? (
        <SkeletonInline className="h-6 w-56" />
      ) : status === null ? (
        <p className="text-[13px] text-bad" role="alert">
          {x(
            "পুশের অবস্থা জানা যায়নি। পেজ আবার লোড করুন।",
            "Push status could not be loaded. Reload the page.",
          )}
        </p>
      ) : (
        <div className="flex items-center gap-2 flex-wrap text-[13px]">
          {configured ? (
            <Badge t="ok" icon="BadgeCheck">
              {x("Firebase পুশ চালু আছে", "Firebase push is configured")}
            </Badge>
          ) : (
            <Badge t="warn" icon="EyeOff">
              {x("Firebase পুশ সেটআপ হয়নি", "Firebase push is not configured")}
            </Badge>
          )}
          <span className="text-muted">
            {x(
              `নিবন্ধিত ডিভাইস: ${num(status.tokenCount, lang)}`,
              `Registered devices: ${status.tokenCount}`,
            )}
          </span>
        </div>
      )}
      {status !== null &&
        ((status.missingClientEnv?.length ?? 0) > 0 ||
          (status.missingServerEnv?.length ?? 0) > 0 ||
          status.projectIdMatch === false ||
          status.adminInitError) && (
          <div className="rounded-lg bg-warn-s border border-warn-b px-3 py-2 text-[12.5px] leading-relaxed grid gap-1">
            {(status.missingClientEnv?.length ?? 0) > 0 && (
              <span>
                {x("ব্রাউজারের মান নেই: ", "Missing browser values: ")}
                <code>{status.missingClientEnv?.join(", ")}</code>
              </span>
            )}
            {(status.missingServerEnv?.length ?? 0) > 0 && (
              <span>
                {x("সার্ভারের মান নেই: ", "Missing server values: ")}
                <code>{status.missingServerEnv?.join(", ")}</code>
              </span>
            )}
            {status.projectIdMatch === false && (
              <span>
                {x(
                  "ব্রাউজার আর সার্ভারের Firebase project এক নয়। দুটোই একই project থেকে নিন।",
                  "Browser and server Firebase projects differ. Use the same project for both.",
                )}
              </span>
            )}
            {status.privateKey?.present &&
              (!status.privateKey.beginsWithHeader ||
                !status.privateKey.endsWithFooter) && (
                <span>
                  {x(
                    "FIREBASE_PRIVATE_KEY-এর আকার ঠিক মনে হচ্ছে না। BEGIN/END PRIVATE KEY অংশসহ পুরোটা বসান।",
                    "FIREBASE_PRIVATE_KEY looks malformed. Paste the whole key including BEGIN/END PRIVATE KEY lines.",
                  )}
                </span>
              )}
            {status.adminInitError && (
              <span>
                {x("Firebase চালু হতে পারেনি: ", "Firebase init failed: ")}
                <code>{status.adminInitError}</code>
              </span>
            )}
            <span className="text-muted">
              {x(
                "মান বদলালে dev server রিস্টার্ট করুন, তারপর এই পেজ আবার লোড করুন।",
                "After changing values, restart the dev server, then reload this page.",
              )}
            </span>
          </div>
        )}
      {!configured && status !== null && (
        <p className="rounded-lg bg-surface2 border border-line px-3 py-2 text-[12.5px] text-muted leading-relaxed">
          {x(
            "সার্ভারের .env ফাইলে Firebase-এর মানগুলো বসিয়ে সার্ভার রিস্টার্ট করুন। ধাপে ধাপে নির্দেশনা docs/firebase-push.md ফাইলে আছে। সেটআপ না হওয়া পর্যন্ত অ্যাপের ভিতরের নোটিফিকেশন আগের মতোই চলবে।",
            "Set the Firebase values in the server .env and restart. Step by step guide: docs/firebase-push.md. Until then, in-app notifications keep working as before.",
          )}
        </p>
      )}
      <label className="grid gap-1">
        <span className="text-[13px] font-medium">
          {x("ব্রডকাস্টের শিরোনাম", "Broadcast title")}
        </span>
        <input
          value={title}
          maxLength={MAX_BROADCAST_TITLE_LENGTH}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={x("যেমন: নতুন বই এসেছে", "For example: New books are here")}
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-[13px] font-medium">
          {x("বার্তা", "Message")}
        </span>
        <textarea
          value={body}
          maxLength={MAX_BROADCAST_BODY_LENGTH}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-[13px] font-medium">
          {x("লিংক (ঐচ্ছিক)", "Link (optional)")}
        </span>
        <input
          value={link}
          maxLength={MAX_BROADCAST_LINK_LENGTH}
          onChange={(e) => setLink(e.target.value)}
          placeholder="/listings"
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
        <span className="text-[12px] text-muted">
          {x(
            "সাইটের পথ যেমন /listings, অথবা https লিংক। খালি থাকলে হোমপেজ খুলবে।",
            "A site path like /listings, or an https link. Empty opens the homepage.",
          )}
        </span>
      </label>
      {result && <p className="text-[13px] text-muted">{result}</p>}
      <Btn
        v="secondary"
        icon="Send"
        st={!configured || sending ? "disabled" : "default"}
        onClick={() => setConfirming(true)}
      >
        {x("সবাইকে পাঠান", "Send to all users")}
      </Btn>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setConfirming(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full md:w-auto md:max-w-md bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl p-5 grid gap-3">
            <b className="font-serif text-[17px] flex items-center gap-2">
              <Icon n="Send" s={18} />
              {x("ব্রডকাস্ট পাঠাবেন?", "Send this broadcast?")}
            </b>
            <p className="text-[14px] text-muted">
              {x(
                "নিবন্ধিত সব ডিভাইসে এই বার্তা যাবে।",
                "This message goes to every registered device.",
              )}
            </p>
            <div className="rounded-lg bg-surface2 border border-line p-3 grid gap-1">
              <b className="text-[14px]">{title}</b>
              <span className="text-[13px] text-muted">{body}</span>
              {link && (
                <span className="text-[12px] text-muted break-all">{link}</span>
              )}
            </div>
            <div className="flex gap-2">
              <Btn full v="secondary" onClick={() => setConfirming(false)}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn
                full
                st={sending ? "disabled" : "default"}
                onClick={send}
              >
                {sending
                  ? x("পাঠানো হচ্ছে", "Sending")
                  : x("পাঠান", "Send")}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
