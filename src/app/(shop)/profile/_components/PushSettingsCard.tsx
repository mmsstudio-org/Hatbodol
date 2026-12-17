// HatBadal — push notification settings card.
// Master toggle, device registration state and a test push to the
// user's own devices. Turning the toggle off removes every device
// token server-side; turning it on asks the browser permission and
// registers this device.

"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Btn, Icon, SkeletonInline, Switch } from "@/components/ui";
import { apiGet, apiSend } from "@/lib/api";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  isPushClientConfigured,
  isPushSupported,
  registerPush,
  removePushToken,
  storedPushToken,
} from "@/lib/push-client";

interface PushStatus {
  serverConfigured: boolean;
  clientConfigured: boolean;
  enabled: boolean;
  tokenCount: number;
  missingClientEnv?: string[];
  missingServerEnv?: string[];
  projectIdMatch?: boolean | null;
  adminInitError?: string | null;
}

export default function PushSettingsCard() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState("");
  const [msgOk, setMsgOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [permission, setPermission] = useState<string>(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported",
  );

  const {
    data: status,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["push", "status"],
    queryFn: () => apiGet<PushStatus>("/api/push/status"),
  });

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["push", "status"] });

  const toggleMutation = useMutation({
    mutationFn: (enabled: boolean) =>
      apiSend("/api/push/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      }),
    onSuccess: invalidate,
  });

  const testMutation = useMutation({
    mutationFn: () =>
      apiSend<{
        ok: boolean;
        sent: number;
        configured: boolean;
        reason?: string;
        errors?: { code: string; count: number }[];
        missingEnv?: string[];
      }>("/api/push/test", { method: "POST" }),
    onSuccess: (d) => {
      if (d.sent > 0) {
        setMsgOk(true);
        setMsg(x("টেস্ট নোটিফিকেশন পাঠানো হয়েছে।", "Test notification sent."));
      } else {
        setMsgOk(false);
        if (d.reason === "no_tokens") {
          setMsg(
            x(
              "কোনো ডিভাইস নিবন্ধিত নেই। আগে নিচের বাটনে এই ডিভাইস চালু করুন।",
              "No device is registered. Enable this device with the button below first.",
            ),
          );
        } else if (d.reason === "disabled") {
          setMsg(x("পুশ বন্ধ আছে। আগে চালু করুন।", "Push is off. Turn it on first."));
        } else if (d.reason === "unconfigured" || !d.configured) {
          setMsg(
            x(
              `Firebase সেটআপ অসম্পূর্ণ${d.missingEnv?.length ? `: ${d.missingEnv.join(", ")}` : ""}। মান বসিয়ে সার্ভার রিস্টার্ট করুন।`,
              `Firebase setup is incomplete${d.missingEnv?.length ? `: ${d.missingEnv.join(", ")}` : ""}. Set the values and restart the server.`,
            ),
          );
        } else if (d.reason === "admin_init_failed") {
          setMsg(
            x(
              `Firebase সার্ভার চালু হতে পারেনি${d.errors?.[0] ? ` (${d.errors[0].code})` : ""}। FIREBASE_PRIVATE_KEY ঠিক আছে কিনা দেখুন।`,
              `Firebase server init failed${d.errors?.[0] ? ` (${d.errors[0].code})` : ""}. Check FIREBASE_PRIVATE_KEY.`,
            ),
          );
        } else {
          setMsg(
            x(
              `পাঠানো যায়নি${d.errors?.length ? ` (${d.errors.map((e) => e.code).join(", ")})` : ""}।`,
              `Could not send${d.errors?.length ? ` (${d.errors.map((e) => e.code).join(", ")})` : ""}.`,
            ),
          );
        }
      }
      invalidate();
    },
    onError: () => {
      setMsgOk(false);
      setMsg(x("টেস্ট পাঠানো যায়নি।", "The test could not be sent."));
    },
  });

  const clientConfiguredHere = isPushClientConfigured();
  const configured = Boolean(
    status?.serverConfigured && status?.clientConfigured && clientConfiguredHere,
  );
  const supported = isPushSupported();
  const missing = [
    ...(status?.missingClientEnv ?? []),
    ...(status?.missingServerEnv ?? []),
  ];

  const enableThisDevice = async () => {
    setMsg("");
    setBusy(true);
    try {
      await toggleMutation.mutateAsync(true);
      const result = await registerPush(true, { force: true });
      setPermission(
        "Notification" in window ? Notification.permission : "unsupported",
      );
      if (result.ok) {
        setMsgOk(true);
        setMsg(
          x(
            "এই ডিভাইসে পুশ নোটিফিকেশন চালু হয়েছে।",
            "Push notifications are on for this device.",
          ),
        );
      } else {
        setMsgOk(false);
        setMsg(
          result.reason === "denied"
            ? x(
                "ব্রাউজারে নোটিফিকেশন বন্ধ আছে। ব্রাউজারের সাইট সেটিংস থেকে অনুমতি দিন।",
                "Notifications are blocked in this browser. Allow them in the browser site settings.",
              )
            : result.reason === "unconfigured"
              ? x(
                  "ব্রাউজারের Firebase মান বসানো হয়নি। নিচের তালিকা দেখুন।",
                  "Browser Firebase values are missing. See the list below.",
                )
              : x(
                  `চালু করা যায়নি${result.detail ? ` (${result.detail})` : ""}। আবার চেষ্টা করুন।`,
                  `Could not turn it on${result.detail ? ` (${result.detail})` : ""}. Please try again.`,
                ),
        );
      }
      invalidate();
    } catch {
      setMsgOk(false);
      setMsg(x("চালু করা যায়নি। আবার চেষ্টা করুন।", "Could not turn it on. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const onToggle = async (next: boolean) => {
    if (next) {
      await enableThisDevice();
      return;
    }
    setMsg("");
    setBusy(true);
    try {
      if (!next) {
        await toggleMutation.mutateAsync(false);
        await removePushToken();
        setMsg(
          x(
            "পুশ নোটিফিকেশন বন্ধ করা হয়েছে।",
            "Push notifications are off.",
          ),
        );
        return;
      }
      await toggleMutation.mutateAsync(true);
      const result = await registerPush(true, { force: true });
      if (result.ok) {
        setMsg(
          x("পুশ নোটিফিকেশন চালু হয়েছে।", "Push notifications are on."),
        );
      } else if (result.reason === "denied") {
        setMsg(
          x(
            "ব্রাউজারে নোটিফিকেশন বন্ধ আছে। ব্রাউজারের সাইট সেটিংস থেকে অনুমতি দিন।",
            "Notifications are blocked in this browser. Allow them in the browser site settings.",
          ),
        );
      } else if (result.reason === "unsupported") {
        setMsg(
          x(
            "এই ব্রাউজারে পুশ নোটিফিকেশন চলবে না।",
            "This browser does not support push notifications.",
          ),
        );
      } else if (result.reason === "unconfigured") {
        setMsg(
          x(
            "পুশ এখনো সেটআপ করা হয়নি।",
            "Push is not set up yet.",
          ),
        );
      } else {
        setMsg(
          x(
            "চালু করা যায়নি। আবার চেষ্টা করুন।",
            "Could not turn it on. Please try again.",
          ),
        );
      }
      invalidate();
    } catch {
      setMsgOk(false);
      setMsg(x("বন্ধ করা যায়নি। আবার চেষ্টা করুন।", "Could not turn it off. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-2 min-w-0">
      <h3 className="flex items-center gap-2 font-bold">
        <Icon n="Bell" s={18} />
        {x("পুশ নোটিফিকেশন", "Push notifications")}
      </h3>
      {isPending ? (
        <SkeletonInline className="h-6 w-48" />
      ) : isError || !status ? (
        <div className="grid gap-2">
          <p className="text-[13px] text-bad" role="alert">
            {x(
              "পুশের অবস্থা জানা যায়নি। লগইন করা আছে কিনা দেখে আবার চেষ্টা করুন।",
              "Push status could not be loaded. Check you are signed in, then retry.",
            )}
          </p>
          <Btn v="secondary" onClick={() => void refetch()}>
            {x("আবার চেষ্টা করুন", "Retry")}
          </Btn>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[14px]">
              {x(
                "প্রস্তাব ও লিস্টিংয়ের খবর সাথে সাথে পান",
                "Get proposal and listing updates right away",
              )}
            </span>
            <Switch
              on={Boolean(status.enabled)}
              loading={busy}
              ariaLabel={x("পুশ নোটিফিকেশন", "Push notifications")}
              onChange={(v) => void onToggle(v)}
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap text-[13px] text-muted">
            {!configured ? (
              <Badge t="warn" icon="EyeOff">
                {x("এখনো সেটআপ হয়নি", "Not set up yet")}
              </Badge>
            ) : !supported ? (
              <Badge t="warn" icon="EyeOff">
                {x("ব্রাউজারে চলবে না", "Not supported in this browser")}
              </Badge>
            ) : permission === "denied" ? (
              <Badge t="warn" icon="EyeOff">
                {x("ব্রাউজারে বন্ধ আছে", "Blocked in this browser")}
              </Badge>
            ) : (
              <span>
                {x(
                  `নিবন্ধিত ডিভাইস: ${num(status.tokenCount, lang)}`,
                  `Registered devices: ${status.tokenCount}`,
                )}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap text-[13px] text-muted">
            <span>
              {x("এই ডিভাইস: ", "This device: ")}
              {storedPushToken()
                ? x("নিবন্ধিত", "registered")
                : x("নিবন্ধিত নয়", "not registered")}
            </span>
            <span>
              {x("অনুমতি: ", "Permission: ")}
              {permission === "granted"
                ? x("দেওয়া আছে", "granted")
                : permission === "denied"
                  ? x("বন্ধ করা আছে", "blocked")
                  : permission === "default"
                    ? x("এখনো দেওয়া হয়নি", "not given yet")
                    : x("এই ব্রাউজারে চলবে না", "unsupported")}
            </span>
          </div>
          {configured && supported && permission === "denied" && (
            <div className="rounded-lg bg-warn-s border border-warn-b px-3 py-2 text-[13px] leading-relaxed grid gap-1" role="alert">
              <strong>{x("ব্রাউজারে নোটিফিকেশন বন্ধ আছে", "Notifications are blocked in this browser")}</strong>
              <span>
                {x(
                  "ব্রাউজার আর অনুমতি চাইবে না, নিজে চালু করতে হবে: ঠিকানার পাশের তালা/সেটিংস আইকনে চাপুন, Site settings খুলুন, Notifications-এ Allow বেছে নিন, তারপর এই পেজ আবার লোড করে নিচের বাটনে চাপুন।",
                  "The browser will not ask again, so turn it on yourself: tap the lock/settings icon beside the address, open Site settings, set Notifications to Allow, then reload this page and tap the button below.",
                )}
              </span>
            </div>
          )}
          {configured && supported && permission === "default" && (
            <div className="rounded-lg bg-info-s border border-info-b px-3 py-2 text-[13px] leading-relaxed" role="status">
              {x(
                "এই ডিভাইসে এখনো নোটিফিকেশনের অনুমতি দেওয়া হয়নি। নিচের বাটনে চাপলে ব্রাউজার অনুমতি চাইবে, Allow বেছে নিন।",
                "This device has not given notification permission yet. Tap the button below and choose Allow when the browser asks.",
              )}
            </div>
          )}
          {configured && supported && permission === "granted" && status.enabled && storedPushToken() && (
            <div className="rounded-lg bg-ok-s border border-ok-b px-3 py-2 text-[13px] leading-relaxed" role="status">
              {x(
                "এই ডিভাইসে পুশ নোটিফিকেশন চালু আছে। বন্ধ করতে চাইলে উপরের সুইচ বন্ধ করুন।",
                "Push notifications are on for this device. Use the switch above to turn them off.",
              )}
            </div>
          )}
          {(missing.length > 0 ||
            status.projectIdMatch === false ||
            status.adminInitError ||
            !clientConfiguredHere) && (
            <div className="rounded-lg bg-warn-s border border-warn-b px-3 py-2 text-[12.5px] leading-relaxed grid gap-1">
              {missing.length > 0 && (
                <span>
                  {x("যে মানগুলো নেই: ", "Missing values: ")}
                  <code className="break-all">{missing.join(", ")}</code>
                </span>
              )}
              {!clientConfiguredHere && missing.length === 0 && (
                <span>
                  {x(
                    "ব্রাউজারের Firebase মান পাওয়া যাচ্ছে না। .env.local বদলালে dev server রিস্টার্ট করে পেজ আবার লোড করুন।",
                    "Browser Firebase values are not visible. After editing .env.local, restart the dev server and reload.",
                  )}
                </span>
              )}
              {status.projectIdMatch === false && (
                <span>
                  {x(
                    "ব্রাউজার আর সার্ভারের Firebase project এক নয়।",
                    "Browser and server Firebase projects differ.",
                  )}
                </span>
              )}
              {status.adminInitError && (
                <span>
                  {x("Firebase চালু হতে পারেনি: ", "Firebase init failed: ")}
                  <code>{status.adminInitError}</code>
                </span>
              )}
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <Btn
              v={permission === "granted" && storedPushToken() ? "secondary" : "primary"}
              st={busy ? "disabled" : "default"}
              onClick={() => void enableThisDevice()}
            >
              {busy
                ? x("চালু হচ্ছে", "Enabling")
                : permission === "denied"
                  ? x("অনুমতি দেওয়ার পর আবার চেষ্টা করুন", "I allowed it, try again")
                  : permission === "granted" && storedPushToken()
                    ? x("এই ডিভাইস আবার নিবন্ধন করুন", "Re-register this device")
                    : x("নোটিফিকেশন চালু করুন", "Turn on notifications")}
            </Btn>
            <Btn
              v="secondary"
              st={busy || testMutation.isPending ? "disabled" : "default"}
              onClick={() => {
                setMsg("");
                testMutation.mutate();
              }}
            >
              {testMutation.isPending
                ? x("পাঠানো হচ্ছে", "Sending")
                : x("টেস্ট নোটিফিকেশন পাঠান", "Send a test notification")}
            </Btn>
          </div>
          <p className="text-[12.5px] text-muted leading-relaxed">
            {x(
              "টেস্টের সময় এই ট্যাব খোলা থাকলে নোটিফিকেশন টোস্ট হিসেবে আসবে, ট্যাব বন্ধ থাকলে ব্রাউজারের নোটিফিকেশন আসবে।",
              "With this tab open, the test arrives as an in-page toast. With the tab closed, it arrives as a browser notification.",
            )}
          </p>
          {msg && (
            <p
              className={`text-[13px] ${msgOk ? "text-ok" : "text-bad"}`}
              role="alert"
              aria-live="polite"
            >
              {msg}
            </p>
          )}
        </>
      )}
    </div>
  );
}
