// HatBodol — push permission prompt and foreground messages.
// Signed-in only: guests never see a prompt. After sign-in, when
// permission is undecided and the prompt was not dismissed in the
// last 7 days, a friendly card explains the benefit; Enable asks
// the browser and registers this device. When permission is
// already granted, the token is silently refreshed on each visit.
// Foreground pushes toast and refresh the notification bell/list.

"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Btn, Icon } from "@/components/ui";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import {
  dismissPushPrompt,
  isPushClientConfigured,
  isPushSupported,
  onForegroundPush,
  pushPromptDismissedRecently,
  registerPush,
} from "@/lib/push-client";

interface PushStatus {
  serverConfigured: boolean;
  clientConfigured: boolean;
  enabled: boolean;
  tokenCount: number;
}

export default function PushManager() {
  const x = useT2();
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();
  const [showPrompt, setShowPrompt] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const signedIn = status === "authenticated" && Boolean(session?.user?.id);

  const { data: pushStatus } = useQuery({
    queryKey: ["push", "status"],
    queryFn: () => apiGet<PushStatus>("/api/push/status").catch(() => null),
    enabled: signedIn,
    staleTime: 5 * 60 * 1000,
  });

  const pushReady =
    signedIn &&
    pushStatus?.enabled === true &&
    pushStatus.clientConfigured &&
    pushStatus.serverConfigured &&
    isPushSupported() &&
    isPushClientConfigured();

  // Silent token refresh when permission is already granted, plus
  // the foreground message listener. Runs once per sign-in.
  useEffect(() => {
    if (!pushReady) return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    if (Notification.permission === "granted") {
      void registerPush(false, { userId: session?.user?.id });
    } else if (
      Notification.permission === "default" &&
      !pushPromptDismissedRecently()
    ) {
      // Show the friendly card shortly after sign-in, not as a
      // browser prompt on page load.
      const timer = setTimeout(() => {
        if (!cancelled) setShowPrompt(true);
      }, 1500);
      unsubscribe = () => clearTimeout(timer);
    }
    void onForegroundPush((msg) => {
      toast.info(msg.body ? `${msg.title}: ${msg.body}` : msg.title);
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["proposals"] });
    }).then((unsub) => {
      if (cancelled) unsub();
      else {
        const previous = unsubscribe;
        unsubscribe = () => {
          previous?.();
          unsub();
        };
      }
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [pushReady, queryClient, session?.user?.id]);

  if (!showPrompt || !pushReady) return null;

  const enable = async () => {
    setEnabling(true);
    const result = await registerPush(true, { userId: session?.user?.id, force: true });
    setEnabling(false);
    setShowPrompt(false);
    if (result.ok) {
      toast.success(
        x("পুশ নোটিফিকেশন চালু হয়েছে।", "Push notifications are on."),
      );
      void queryClient.invalidateQueries({ queryKey: ["push", "status"] });
    } else if (result.reason === "denied") {
      dismissPushPrompt();
      toast.info(
        x(
          "নোটিফিকেশন বন্ধ আছে। পরে সেটিংস থেকে চালু করতে পারবেন।",
          "Notifications are off. You can turn them on later in Settings.",
        ),
      );
    }
  };

  const dismiss = () => {
    dismissPushPrompt();
    setShowPrompt(false);
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 inset-x-4 md:inset-x-auto md:right-6 md:w-96 z-50 bg-surface border border-line rounded-xl shadow-xl p-4 grid gap-3">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-full bg-accent-s text-accent grid place-items-center shrink-0">
          <Icon n="Bell" s={20} />
        </span>
        <div className="min-w-0">
          <b className="text-[15px]">
            {x("নোটিফিকেশন চালু করুন", "Turn on notifications")}
          </b>
          <p className="text-[13px] text-muted leading-snug">
            {x(
              "নতুন প্রস্তাব, প্রস্তাব গৃহীত বা প্রত্যাখ্যাত হলে সাথে সাথে জানতে পারবেন, অ্যাপ খোলা না থাকলেও।",
              "Hear about new proposals and accept or decline decisions right away, even when the app is closed.",
            )}
          </p>
        </div>
        <button
          type="button"
          aria-label={x("বন্ধ", "Close")}
          onClick={dismiss}
          className="cursor-pointer text-muted shrink-0"
        >
          <Icon n="X" s={18} />
        </button>
      </div>
      <div className="flex gap-2">
        <Btn full v="secondary" onClick={dismiss}>
          {x("পরে", "Later")}
        </Btn>
        <Btn
          full
          st={enabling ? "disabled" : "default"}
          onClick={() => void enable()}
        >
          {enabling ? x("চালু হচ্ছে", "Turning on") : x("চালু করুন", "Enable")}
        </Btn>
      </div>
    </div>
  );
}
