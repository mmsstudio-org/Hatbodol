// HatBodol — phone verification toggle (Super Admin only).
// Reads and writes the phone_verification_required Site Setting.
// When ON, a saved phone must be verified before it counts as
// verified (L1). When OFF (default), a saved phone just works.
// Non-super-admins get 403 from the API, so the card hides itself.

"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Switch } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";

export default function PhoneVerificationToggle() {
  const x = useT2();
  const [required, setRequired] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/admin/settings/phone-verification")
      .then(async (res) => {
        if (cancelled || !res.ok) return;
        const d = (await res.json()) as { required: boolean };
        setRequired(d.required);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  if (required === null) return null;

  const toggle = async (v: boolean) => {
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/settings/phone-verification", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ required: v }),
      });
      if (!res.ok) {
        setMsg(
          x("বদল করা যায়নি। আবার চেষ্টা করুন।", "Could not change. Try again."),
        );
        return;
      }
      setRequired(v);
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
    } catch {
      setMsg(
        x("বদল করা যায়নি। আবার চেষ্টা করুন।", "Could not change. Try again."),
      );
    } finally {
      setSaving(false);
    }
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
