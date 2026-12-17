"use client";

// HatBadal - accepted/reserved proposal contact card. Shown only
// to the two parties of an accepted or reserved proposal. The
// server decides which phone, if any, reaches this component.

import Link from "next/link";
import { toast } from "react-toastify";
import { useT2 } from "@/lib/i18n";
import { Avatar, Btn, Icon } from "@/components/ui";

export default function ContactCard({
  userId,
  name,
  image,
  phone,
  note,
  meetupPoint,
  preferredTime,
  roleLabel,
  phoneHiddenReason,
}: {
  userId: string;
  name: string;
  image?: string | null;
  phone?: string | null;
  note?: string | null;
  meetupPoint?: string;
  preferredTime?: string;
  roleLabel: string;
  /** Why no phone is shown, when known. */
  phoneHiddenReason?: "not_shared" | "no_phone" | null;
}) {
  const x = useT2();
  const cleanPhone = phone?.trim() || null;

  const copyPhone = async () => {
    if (!cleanPhone) return;
    try {
      await navigator.clipboard.writeText(cleanPhone);
      toast.success(x("নম্বর কপি হয়েছে", "Number copied"));
    } catch {
      toast.error(x("কপি করা যায়নি", "Could not copy"));
    }
  };

  return (
    <div className="rounded-lg border border-ok-b bg-ok-s p-4 grid gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <Avatar n={name} s={48} img={image ?? null} />
        <div className="flex-1 min-w-0">
          <div className="text-[12px] text-muted">{roleLabel}</div>
          <Link
            href={`/user/${userId}`}
            className="font-semibold hover:text-accent truncate block"
          >
            {name}
          </Link>
        </div>
        <Icon n="Phone" s={18} c="text-accent shrink-0" />
      </div>

      {cleanPhone ? (
        <div className="flex items-center gap-2 flex-wrap">
          <a
            href={`tel:${cleanPhone.replace(/[^+\d]/g, "")}`}
            className="inline-flex items-center gap-2 min-h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
          >
            <Icon n="Phone" s={16} />
            {x("কল করুন", "Call")} {cleanPhone}
          </a>
          <Btn v="secondary" size="lg" icon="Copy" onClick={copyPhone}>
            {x("কপি", "Copy")}
          </Btn>
        </div>
      ) : (
        <div className="grid gap-2 text-[14px] leading-relaxed">
          <p>
            {phoneHiddenReason === "not_shared"
              ? x(
                  "তিনি ফোন নম্বর শেয়ার করেননি। নিচের নোট আর সাক্ষাতের তথ্য অনুযায়ী দেখা করুন।",
                  "They chose not to share a phone number. Please follow the note and meetup details below.",
                )
              : x(
                  "তাঁর অ্যাকাউন্টে ফোন নম্বর দেওয়া নেই। নোট আর সাক্ষাতের তথ্য অনুযায়ী দেখা করুন।",
                  "They have not added a phone number to their account. Please follow the note and meetup details.",
                )}
          </p>
          <Link
            href="/profile#settings"
            className="inline-flex items-center gap-2 min-h-11 px-4 rounded-[6px] border border-line bg-surface font-semibold w-fit"
          >
            <Icon n="Settings" s={16} />
            {x(
              "আপনার ফোন নম্বর প্রোফাইল সেটিংসে যোগ করুন",
              "Add your phone number in profile settings",
            )}
          </Link>
        </div>
      )}

      {note && (
        <div className="rounded-lg bg-surface border border-line p-3 text-[14px] leading-relaxed">
          <div className="text-[12px] text-muted mb-1">
            {x("নোট", "Note")}
          </div>
          {note}
        </div>
      )}

      {(meetupPoint || preferredTime) && (
        <div className="flex gap-3 text-[13px] text-muted flex-wrap">
          {meetupPoint && (
            <span className="inline-flex items-center gap-1">
              <Icon n="MapPin" s={14} />
              {meetupPoint}
            </span>
          )}
          {preferredTime && (
            <span className="inline-flex items-center gap-1">
              <Icon n="Clock" s={14} />
              {preferredTime}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
