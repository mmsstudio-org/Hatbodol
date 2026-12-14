// HatBodol — phone verification toggle (Super Admin only).
// Reads and writes the phone_verification_required Site Setting.
// When ON, a saved phone must be verified before it counts as
// phone verified. When OFF (default), a saved phone just works.
// Non-super-admins get 403 from the API, so the card hides itself.

"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Switch, SkeletonAvatarRow, SkeletonBlock } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export default function PhoneVerificationToggle() {
  const x = useT2();
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState("");

  const { data, isPending: loading } = useQuery({
    queryKey: ["admin", "settings", "phone-verification"],
    queryFn: () =>
      apiGet<{ required: boolean }>(
        "/api/admin/settings/phone-verification",
      ).catch(() => null),
  });
  const required = data?.required ?? null;

  const toggleMutation = useMutation({
    mutationFn: (v: boolean) =>
      apiSend("/api/admin/settings/phone-verification", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ required: v }),
      }),
    onSuccess: (_d, v) => {
      queryClient.setQueryData<{ required: boolean }>(
        ["admin", "settings", "phone-verification"],
        { required: v },
      );
      setMsg(
        v
          ? x(
              "চালু হয়েছে: এখন থেকে ফোন যাচাই লাগবে।",
              "On: phone verification is now required.",
            )
          : x(
              "বন্ধ হয়েছে: ফোন যাচাই ছাড়াই ব্যবহার করা যাবে।",
              "Off: phones work without verification.",
            ),
      );
    },
    onError: () => {
      setMsg(
        x("বদল করা যায়নি। আবার চেষ্টা করুন।", "Could not change. Try again."),
      );
    },
  });
  const saving = toggleMutation.isPending;

  if (loading) {
    return (
      <Card className="mb-4">
        <div
          className="flex min-h-12 items-center gap-3"
          aria-busy="true"
          aria-label={x("ফোন যাচাইয়ের সেটিং লোড হচ্ছে", "Loading phone verification setting")}
        >
          <div className="min-w-0 flex-1">
            <SkeletonAvatarRow compact />
          </div>
          <SkeletonBlock className="h-7 w-12 rounded-full" />
        </div>
      </Card>
    );
  }
  if (required === null) return null;

  const toggle = (v: boolean) => {
    setMsg("");
    toggleMutation.mutate(v);
  };

  return (
    <Card className="mb-4">
      <div className="flex justify-between items-center gap-3 min-h-12">
        <div>
          <div className="font-semibold text-[15px]">
            {x("ফোন যাচাই", "Phone verification")}
          </div>
          <p className="text-[13px] text-muted">
            {x(
              "চালু থাকলে নতুন ফোন নম্বর যাচাই না হওয়া পর্যন্ত যাচাইকৃত হিসেবে গণ্য হবে না।",
              "When on, a new phone number does not count as verified until an admin verifies it.",
            )}
          </p>
          {msg && <p className="text-[13px] text-muted mt-1">{msg}</p>}
        </div>
        <Switch
          on={required}
          st={saving ? "disabled" : "default"}
          onChange={(v) => void toggle(v)}
        />
      </div>
    </Card>
  );
}
