"use client";

// HatBodol — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { num, useLang, useT2 } from "@/lib/i18n";
import { setAnalyticsUserProperties, trackEvent } from "@/lib/analytics";
import { Badge, Btn, SkeletonAvatarRow } from "@/components/ui";
import {
  StatusMsg, cardClass, inputClass, type Status,
} from "./settings-shared";

/* ---------- Phone and OTP ---------- */

interface PhoneStatus {
  phone: string | null;
  verified: boolean;
  verificationRequired: boolean;
  otpAvailable: boolean;
}

// Server OTP errors arrive as stable codes; the copy shown to the
// user is localized here, never the raw bilingual server string.
const OTP_ERRORS: Record<string, [string, string]> = {
  invalid_phone: [
    "সঠিক ফোন নম্বর দিন, যেমন 01XXXXXXXXX।",
    "Enter a valid phone number, like 01XXXXXXXXX.",
  ],
  taken: [
    "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
    "This number is already used by another account.",
  ],
  not_available: [
    "SMS দিয়ে ফোন যাচাই এখন চালু নেই।",
    "Phone verification by SMS is not available right now.",
  ],
  cooldown: [
    "কিছুক্ষণ পরে আবার কোড পাঠান।",
    "Please wait a little before requesting another code.",
  ],
  daily_limit: [
    "আজকের কোড পাঠানোর সীমা শেষ। পরে আবার চেষ্টা করুন।",
    "Today's code limit is finished. Please try again later.",
  ],
  send_failed: [
    "SMS পাঠানো যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
    "The SMS could not be sent. Please try again later.",
  ],
  invalid_code: [
    "কোডটি সঠিক নয়। SMS-এর ৬ সংখ্যার কোডটি আবার দেখুন।",
    "The code is not correct. Check the 6-digit code in the SMS again.",
  ],
  expired_code: [
    "কোডটির মেয়াদ শেষ। নতুন কোড পাঠান।",
    "The code has expired. Request a new code.",
  ],
};

/** Client mirror of the server normalizer, for flow decisions only. */
function normalizePhoneInput(raw: string): string | null {
  const digits = raw.replace(/[\s\-()]/g, "");
  let n = digits;
  if (n.startsWith("+880")) n = `0${n.slice(4)}`;
  else if (n.startsWith("880")) n = `0${n.slice(3)}`;
  return /^01[3-9]\d{8}$/.test(n) ? n : null;
}

export function PhoneCard() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [phoneMsg, setPhoneMsg] = useState<Status>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpMsg, setOtpMsg] = useState<Status>(null);
  const [resendIn, setResendIn] = useState(0);
  // The pending number the current code was sent to. It is not saved
  // on the account yet; confirming saves and verifies it together.
  // Editing the number to anything else resets this pending state.
  const [otpPhone, setOtpPhone] = useState<string | null>(null);

  const {
    data: phoneStatus,
    isPending: phoneLoading,
    isError: phoneError,
    refetch: refetchPhone,
  } = useQuery({
    queryKey: ["profile", "phone"],
    queryFn: () => apiGet<PhoneStatus>("/api/profile/phone"),
  });

  // Prefill once from the saved number, but never overwrite typing:
  // if the user started editing before the status loaded, their
  // input wins.
  const phoneDirty = useRef(false);
  const phonePrefilled = useRef(false);
  useEffect(() => {
    if (phoneStatus?.phone && !phonePrefilled.current && !phoneDirty.current) {
      phonePrefilled.current = true;
      setPhone(phoneStatus.phone);
    }
  }, [phoneStatus]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const otpErrorText = (code: string) => {
    const pair = OTP_ERRORS[code];
    return pair
      ? x(pair[0], pair[1])
      : x("কিছু ভুল হয়েছে। আবার চেষ্টা করুন।", "Something went wrong. Try again.");
  };

  const refreshPhone = () => {
    void queryClient.invalidateQueries({ queryKey: ["profile", "phone"] });
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
  };

  const savePhoneMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/profile/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: value }),
      });
      const data = (await res.json().catch(() => null)) as
        | (PhoneStatus & { code?: string })
        | null;
      if (!res.ok) throw new Error(data?.code ?? (res.status === 400 ? "invalid" : res.status === 409 ? "taken" : "failed"));
      return data as PhoneStatus;
    },
    onSuccess: (data) => {
      if (data?.phone) setPhone(data.phone);
      phoneDirty.current = false;
      setPhoneMsg({ ok: true, text: x("ফোন নম্বর সংরক্ষিত হয়েছে।", "Phone number saved.") });
      refreshPhone();
    },
    onError: (e) => {
      setPhoneMsg({
        ok: false,
        text:
          e.message === "invalid"
            ? x("সঠিক নম্বর দিন, যেমন 01XXXXXXXXX।", "Enter a valid number, like 01XXXXXXXXX.")
            : e.message === "taken"
              ? x(
                  "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
                  "This number is already used by another account.",
                )
              : e.message === "verification_required"
                ? x(
                    "এই নম্বরটি SMS কোড দিয়ে যাচাই করলেই সংরক্ষিত হবে। কোড পাঠান বোতামটি ব্যবহার করুন।",
                    "This number is saved only after SMS verification. Use the Send code button.",
                  )
                : x("সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", "Could not save. Try again."),
      });
    },
  });
  const savingPhone = savePhoneMutation.isPending;

  const requestOtpMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/profile/phone/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: value }),
      });
      const data = (await res.json().catch(() => null)) as {
        code?: string;
        phone?: string;
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
      } | null;
      if (!res.ok) {
        if (data?.retryAfterSeconds) setResendIn(data.retryAfterSeconds);
        throw new Error(data?.code ?? "failed");
      }
      return { data, sentTo: data?.phone ?? value };
    },
    onSuccess: ({ data, sentTo }) => {
      setOtpPhone(sentTo);
      setOtpCode("");
      setResendIn(data?.resendAfterSeconds ?? 60);
      setOtpMsg({
        ok: true,
        text: x(
          "SMS-এ ৬ সংখ্যার কোড পাঠানো হয়েছে। কোডটি ৫ মিনিটের মধ্যে ব্যবহার করুন।",
          "A 6-digit code was sent by SMS. Use it within 5 minutes.",
        ),
      });
    },
    onError: (e) => setOtpMsg({ ok: false, text: otpErrorText(e.message) }),
  });

  const confirmOtpMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/profile/phone/otp/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpPhone ?? phone, code: otpCode }),
      });
      const data = (await res.json().catch(() => null)) as
        | (PhoneStatus & { code?: string })
        | null;
      if (!res.ok) throw new Error(data?.code ?? "failed");
      return data as PhoneStatus;
    },
    onSuccess: (data) => {
      trackEvent("phone_verified", { method: "sms_otp" });
      setAnalyticsUserProperties({ phone_verified: true });
      if (data?.phone) setPhone(data.phone);
      phoneDirty.current = false;
      setOtpCode("");
      setOtpPhone(null);
      setResendIn(0);
      const done = x(
        "ফোন নম্বর যাচাই ও সংরক্ষণ হয়েছে।",
        "Phone number verified and saved.",
      );
      setOtpMsg({ ok: true, text: done });
      setPhoneMsg({ ok: true, text: done });
      refreshPhone();
    },
    onError: (e) => setOtpMsg({ ok: false, text: otpErrorText(e.message) }),
  });

  const required = Boolean(phoneStatus?.verificationRequired);
  const otpAvailable = Boolean(phoneStatus?.otpAvailable);
  const savedPhone = phoneStatus?.phone ?? null;
  const normalized = normalizePhoneInput(phone);
  const isSavedNumber = normalized !== null && normalized === savedPhone;
  const verifiedCurrent = Boolean(phoneStatus?.verified) && isSavedNumber;
  // Required + SMS: one smart flow, send code first, verify saves.
  const verifyFirst = required && otpAvailable;
  // Not required: plain save, then optional verify of the saved number.
  const optionalVerify =
    !required && otpAvailable && isSavedNumber && !verifiedCurrent;
  const showCodeBox = otpPhone !== null && (verifyFirst || optionalVerify);
  const busy =
    savingPhone || requestOtpMutation.isPending || confirmOtpMutation.isPending;

  const sendCode = () => {
    setOtpMsg(null);
    setPhoneMsg(null);
    if (!normalized) {
      setOtpMsg({ ok: false, text: otpErrorText("invalid_phone") });
      return;
    }
    requestOtpMutation.mutate(normalized);
  };

  const sendCodeLabel = requestOtpMutation.isPending
    ? x("পাঠানো হচ্ছে…", "Sending…")
    : resendIn > 0
      ? x(
          `আবার পাঠান (${num(resendIn, lang)} সেকেন্ড)`,
          `Resend in ${num(resendIn, lang)}s`,
        )
      : otpPhone
        ? x("আবার কোড পাঠান", "Resend code")
        : x("কোড পাঠান", "Send code");

  const codeBox = showCodeBox ? (
    <div className="grid gap-3 rounded-lg bg-surface2 border border-line p-3">
      <div className="grid gap-0.5">
        <span className="text-[14px] font-bold">
          {x("SMS কোডটি দিন", "Enter the SMS code")}
        </span>
        <span className="text-[13px] text-muted leading-relaxed">
          {x(
            `কোডটি ${num(otpPhone ?? "", lang)} নম্বরে পাঠানো হয়েছে। যাচাই হলেই এই নম্বরটি সংরক্ষিত হবে। নম্বর বদলালে নতুন করে কোড পাঠাতে হবে।`,
            `The code was sent to ${otpPhone ?? ""}. This number is saved only when verification succeeds. Changing the number means requesting a new code.`,
          )}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <label htmlFor="profile-otp" className="sr-only">
          {x("SMS কোড", "SMS code")}
        </label>
        <input
          id="profile-otp"
          name="otp"
          value={otpCode}
          disabled={confirmOtpMutation.isPending}
          onChange={(e) =>
            setOtpCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
          }
          placeholder="123456"
          inputMode="numeric"
          autoComplete="one-time-code"
          className={`${inputClass} tracking-[0.2em]`}
        />
        <Btn
          st={
            confirmOtpMutation.isPending || otpCode.length !== 6
              ? "disabled"
              : "default"
          }
          onClick={() => {
            setOtpMsg(null);
            confirmOtpMutation.mutate();
          }}
        >
          {confirmOtpMutation.isPending
            ? x("যাচাই হচ্ছে…", "Verifying…")
            : x("যাচাই ও সংরক্ষণ করুন", "Verify and save")}
        </Btn>
      </div>
      <StatusMsg msg={otpMsg} />
    </div>
  ) : null;

  return (
    <section
      id="settings-phone"
      className={`${cardClass} scroll-mt-24`}
      aria-labelledby="settings-phone-title"
    >
      <h3 id="settings-phone-title" className="font-bold">
        {x("ফোন নম্বর", "Phone number")}
      </h3>

      {phoneLoading ? (
        <div
          aria-busy="true"
          aria-label={x("ফোনের অবস্থা লোড হচ্ছে", "Loading phone status")}
        >
          <SkeletonAvatarRow compact />
        </div>
      ) : phoneError ? (
        <div className="grid gap-2 justify-items-start">
          <p className="text-[13px] text-bad" role="alert">
            {x(
              "ফোনের অবস্থা জানা যায়নি। আবার চেষ্টা করুন।",
              "Phone status could not be loaded. Try again.",
            )}
          </p>
          <Btn v="secondary" size="sm" onClick={() => void refetchPhone()}>
            {x("আবার চেষ্টা করুন", "Try again")}
          </Btn>
        </div>
      ) : (
        <>
          <div className="grid gap-2">
            <label
              htmlFor="profile-phone"
              className="text-[13px] font-semibold text-muted"
            >
              {x("মোবাইল নম্বর", "Mobile number")}
            </label>
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                value={phone}
                disabled={busy}
                onChange={(e) => {
                  phoneDirty.current = true;
                  const next = e.target.value;
                  setPhone(next);
                  // Changing the number resets the pending code: the
                  // old code can never verify a different number.
                  if (otpPhone && normalizePhoneInput(next) !== otpPhone) {
                    setOtpPhone(null);
                    setOtpCode("");
                    setOtpMsg({
                      ok: false,
                      text: x(
                        "নম্বর বদলেছে, তাই আগের কোডটি বাতিল হয়েছে। নতুন নম্বরে আবার কোড পাঠান।",
                        "The number changed, so the previous code is cancelled. Send a new code to the new number.",
                      ),
                    });
                  }
                }}
                placeholder="01XXXXXXXXX"
                inputMode="tel"
                autoComplete="tel"
                className={inputClass}
              />
              {verifyFirst ? (
                verifiedCurrent && !otpPhone ? (
                  <Btn st="disabled" icon="BadgeCheck">
                    {x("যাচাই করা হয়েছে", "Verified")}
                  </Btn>
                ) : (
                  <Btn
                    st={
                      requestOtpMutation.isPending || resendIn > 0 || !phone.trim()
                        ? "disabled"
                        : "default"
                    }
                    onClick={sendCode}
                  >
                    {sendCodeLabel}
                  </Btn>
                )
              ) : (
                <Btn
                  st={savingPhone || !phone.trim() || isSavedNumber ? "disabled" : "default"}
                  onClick={() => {
                    setPhoneMsg(null);
                    if (!normalized) {
                      setPhoneMsg({
                        ok: false,
                        text: x(
                          "সঠিক নম্বর দিন, যেমন 01XXXXXXXXX।",
                          "Enter a valid number, like 01XXXXXXXXX.",
                        ),
                      });
                      return;
                    }
                    savePhoneMutation.mutate(normalized);
                  }}
                >
                  {savingPhone
                    ? x("সংরক্ষণ হচ্ছে…", "Saving…")
                    : isSavedNumber
                      ? x("সংরক্ষিত", "Saved")
                      : x("সংরক্ষণ", "Save")}
                </Btn>
              )}
            </div>
            <p className="text-[12.5px] text-muted leading-relaxed">
              {verifyFirst
                ? verifiedCurrent
                  ? x(
                      "এই নম্বরটি যাচাই ও সংরক্ষণ করা আছে। নম্বর বদলাতে চাইলে নতুন নম্বর লিখে কোড পাঠান।",
                      "This number is verified and saved. To change it, enter the new number and send a code.",
                    )
                  : x(
                      "নম্বর লিখে কোড পাঠান, তারপর SMS কোডটি দিন। যাচাই হলেই নম্বরটি সংরক্ষিত হবে, ভুল নম্বর সংরক্ষিত হবে না।",
                      "Enter the number, send the code, then enter the SMS code. The number is saved only after verification, so a wrong number is never saved.",
                    )
                : required
                  ? x(
                      "SMS যাচাই এখন চালু নেই। নম্বরটি সংরক্ষণ করুন, প্রশাসক যাচাই করবেন।",
                      "SMS verification is not available right now. Save the number and an admin will verify it.",
                    )
                  : x(
                      "নম্বরটি সংরক্ষণ করলেই হবে, যাচাই বাধ্যতামূলক নয়।",
                      "Just save the number. Verification is not required.",
                    )}
            </p>
          </div>

          {savedPhone && (
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              {phoneStatus?.verified ? (
                <Badge t="ok">{x("যাচাই করা হয়েছে", "Verified")}</Badge>
              ) : required ? (
                <Badge t="warn">{x("যাচাই বাকি", "Verification pending")}</Badge>
              ) : (
                <Badge t="ok">{x("সংরক্ষিত", "Saved")}</Badge>
              )}
              <span className="text-muted tabular-nums">
                {num(savedPhone, lang)}
              </span>
            </div>
          )}

          {verifyFirst && codeBox}

          {optionalVerify && (
            <div className="grid gap-2">
              {!otpPhone && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface2 border border-line p-3">
                  <span className="text-[13px] text-muted leading-relaxed">
                    {x(
                      "চাইলে SMS কোড দিয়ে নম্বরটি যাচাই করে রাখতে পারেন। এটি ঐচ্ছিক।",
                      "You can also verify this number with an SMS code. This is optional.",
                    )}
                  </span>
                  <Btn
                    v="secondary"
                    st={
                      requestOtpMutation.isPending || resendIn > 0
                        ? "disabled"
                        : "default"
                    }
                    onClick={sendCode}
                  >
                    {sendCodeLabel}
                  </Btn>
                </div>
              )}
              {codeBox}
            </div>
          )}

          {!showCodeBox && <StatusMsg msg={otpMsg} />}
          <StatusMsg msg={phoneMsg} />
        </>
      )}

      <p className="text-[12px] text-muted">
        {x(
          "একটি নম্বর শুধু একটি অ্যাকাউন্টে ব্যবহার করা যায়। অন্যের নম্বর ব্যবহার করা হলে রিপোর্ট করা যাবে, আর প্রশাসক নম্বরটি সরিয়ে দিতে পারবেন।",
          "One number can be used by one account only. If someone uses your number, you can report it and an admin can remove it.",
        )}
      </p>
    </section>
  );
}
