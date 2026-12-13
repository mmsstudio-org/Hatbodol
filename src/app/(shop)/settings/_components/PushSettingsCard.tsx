// HatBodol — push notification settings card.
// Master toggle, device registration state and a test push to the
// user's own devices. Turning the toggle off removes every device
// token server-side; turning it on asks the browser permission and
// registers this device.

"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Btn, Icon, SkeletonInline, Switch } from "@/components/ui";
import { apiGet, apiSend } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import {
  isPushSupported,
  registerPush,
  removePushToken,
} from "@/lib/push-client";

interface PushStatus {
  serverConfigured: boolean;
  clientConfigured: boolean;
  enabled: boolean;
  tokenCount: number;
}

export default function PushSettingsCard() {
  const x = useT2();
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: status, isPending } = useQuery({
    queryKey: ["push", "status"],
    queryFn: () => apiGet<PushStatus>("/api/push/status").catch(() => null),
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
      apiSend<{ ok: boolean; sent: number; configured: boolean }>(
        "/api/push/test",
        { method: "POST" },
      ),
    onSuccess: (d) => {
      setMsg(
        !d.configured
          ? x(
              "পুশ এখনো সেটআপ করা হয়নি। প্রশাসক Firebase সেটআপ করলে চালু হবে।",
              "Push is not set up yet. It will work once the admin finishes the Firebase setup.",
            )
          : d.sent > 0
            ? x(
                "টেস্ট নোটিফিকেশন পাঠানো হয়েছে।",
                "Test notification sent.",
              )
            : x(
                "কোনো ডিভাইসে পাঠানো যায়নি। আগে এই ডিভাইসে নোটিফিকেশন চালু করুন।",
                "Nothing was sent. Turn notifications on for this device first.",
              ),
      );
    },
    onError: () =>
      setMsg(x("টেস্ট পাঠানো যায়নি।", "The test could not be sent.")),
  });

  const configured = status?.serverConfigured && status?.clientConfigured;
  const supported = isPushSupported();
  const permission =
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported";

  const onToggle = async (next: boolean) => {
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
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
      <b className="flex items-center gap-2">
        <Icon n="Bell" s={18} />
        {x("পুশ নোটিফিকেশন", "Push notifications")}
      </b>
      {isPending ? (
        <SkeletonInline className="h-6 w-48" />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[14px]">
              {x(
                "প্রস্তাব ও বিজ্ঞাপনের খবর সাথে সাথে পান",
                "Get proposal and listing updates right away",
              )}
            </span>
            <Switch
              on={Boolean(status?.enabled)}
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
                  `নিবন্ধিত ডিভাইস: ${status?.tokenCount ?? 0}`,
                  `Registered devices: ${status?.tokenCount ?? 0}`,
                )}
              </span>
            )}
          </div>
          <Btn
            v="secondary"
            st={
              busy || testMutation.isPending || !status?.enabled
                ? "disabled"
                : "default"
            }
            onClick={() => {
              setMsg("");
              testMutation.mutate();
            }}
          >
            {testMutation.isPending
              ? x("পাঠানো হচ্ছে", "Sending")
              : x("টেস্ট নোটিফিকেশন পাঠান", "Send a test notification")}
          </Btn>
          {msg && <p className="text-[13px] text-muted">{msg}</p>}
        </>
      )}
    </div>
  );
}
