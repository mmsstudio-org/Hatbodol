"use client";

// HatBodol — system notice form, shared by publish (Send tab)
// and edit (History tab modal). Title and message in Bangla and
// English, optional link, audience, pin, expiry days and, on
// publish only, the push toggle.

import { useState } from "react";
import { Btn } from "@/components/ui";
import { useT2 } from "@/lib/i18n";
import { AdminSwitch } from "@/app/admin/_components/AdminUI";
import {
  MAX_NOTICE_BODY_LENGTH,
  MAX_NOTICE_EXPIRY_DAYS,
  MAX_NOTICE_LINK_LENGTH,
  MAX_NOTICE_TITLE_LENGTH,
  NOTICE_AUDIENCES,
  NOTICE_AUDIENCE_LABELS,
  validateNotice,
  type NoticeAudience,
  type NoticeInput,
} from "@/lib/system-notices-shared";
import { toast } from "react-toastify";

export interface NoticeFormInitial {
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  link: string;
  audience: NoticeAudience;
  pinned: boolean;
  expiryDays: string;
}

export const EMPTY_NOTICE_FORM: NoticeFormInitial = {
  titleBn: "",
  titleEn: "",
  bodyBn: "",
  bodyEn: "",
  link: "",
  audience: "ALL",
  pinned: false,
  expiryDays: "",
};

const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";
const areaCls =
  "w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent";

export default function NoticeForm({
  initial,
  showPushToggle,
  submitLabel,
  submitting,
  onSubmit,
}: {
  initial: NoticeFormInitial;
  showPushToggle: boolean;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (input: NoticeInput) => void;
}) {
  const x = useT2();
  const [form, setForm] = useState(initial);
  const [sendPush, setSendPush] = useState(false);
  const set = (patch: Partial<NoticeFormInitial>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const submit = () => {
    const validated = validateNotice({ ...form, sendPush });
    if ("error" in validated) {
      toast.error(validated.error);
      return;
    }
    onSubmit(validated.value);
  };

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-2 items-start">
        <label className="grid gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("শিরোনাম (বাংলা)", "Title (Bangla)")}
          </span>
          <input
            value={form.titleBn}
            maxLength={MAX_NOTICE_TITLE_LENGTH}
            onChange={(e) => set({ titleBn: e.target.value })}
            className={inputCls}
          />
        </label>
        <label className="grid gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("শিরোনাম (English)", "Title (English)")}
          </span>
          <input
            value={form.titleEn}
            maxLength={MAX_NOTICE_TITLE_LENGTH}
            onChange={(e) => set({ titleEn: e.target.value })}
            className={inputCls}
          />
        </label>
        <label className="grid gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("বার্তা (বাংলা)", "Message (Bangla)")}
          </span>
          <textarea
            value={form.bodyBn}
            maxLength={MAX_NOTICE_BODY_LENGTH}
            onChange={(e) => set({ bodyBn: e.target.value })}
            rows={3}
            className={areaCls}
          />
        </label>
        <label className="grid gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("বার্তা (English)", "Message (English)")}
          </span>
          <textarea
            value={form.bodyEn}
            maxLength={MAX_NOTICE_BODY_LENGTH}
            onChange={(e) => set({ bodyEn: e.target.value })}
            rows={3}
            className={areaCls}
          />
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-2 items-start">
        <label className="grid gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("লিংক (ঐচ্ছিক)", "Link (optional)")}
          </span>
          <input
            value={form.link}
            maxLength={MAX_NOTICE_LINK_LENGTH}
            onChange={(e) => set({ link: e.target.value })}
            placeholder="/listings"
            className={inputCls}
          />
          <span className="text-[12px] text-muted">
            {x(
              "সাইটের পথ যেমন /listings, অথবা https লিংক।",
              "A site path like /listings, or an https link.",
            )}
          </span>
        </label>
        <label className="grid gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("কাদের জন্য", "Audience")}
          </span>
          <select
            value={form.audience}
            onChange={(e) =>
              set({ audience: e.target.value as NoticeAudience })
            }
            className={inputCls}
          >
            {NOTICE_AUDIENCES.map((audience) => (
              <option key={audience} value={audience}>
                {x(
                  NOTICE_AUDIENCE_LABELS[audience][0],
                  NOTICE_AUDIENCE_LABELS[audience][1],
                )}
              </option>
            ))}
          </select>
          <span className="text-[12px] text-muted">
            {x(
              "টিউটর = টিউটর প্রোফাইল আছে, বিক্রেতা = অন্তত একটি লিস্টিং দিয়েছেন।",
              "Tutors have a tutor profile; sellers have posted at least one listing.",
            )}
          </span>
        </label>
        <label className="grid gap-1 content-start">
          <span className="text-[13px] font-medium">
            {x("মেয়াদ (দিন)", "Expiry (days)")}
          </span>
          <input
            value={form.expiryDays}
            inputMode="numeric"
            min={0}
            max={MAX_NOTICE_EXPIRY_DAYS}
            onChange={(e) =>
              set({ expiryDays: e.target.value.replace(/[^0-9]/g, "") })
            }
            placeholder="0"
            className={inputCls}
          />
          <span className="text-[12px] text-muted">
            {x(
              "০ বা খালি = মেয়াদ শেষ হবে না। সম্পাদনায় দিন আবার আজ থেকে গোনা হবে।",
              "0 or empty = never expires. On edit, days count again from today.",
            )}
          </span>
        </label>
        <div className="grid gap-1 content-start">
          <span className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium">
              {x("উপরে পিন করুন", "Pin on top")}
            </span>
            <AdminSwitch
              on={form.pinned}
              onChange={(pinned) => set({ pinned })}
              ariaLabel={x("উপরে পিন করুন", "Pin on top")}
            />
          </span>
          {showPushToggle && (
            <span className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium">
                {x("পুশ পাঠান", "Send push")}
              </span>
              <AdminSwitch
                on={sendPush}
                onChange={setSendPush}
                ariaLabel={x("পুশ পাঠান", "Send push")}
              />
            </span>
          )}
          {showPushToggle && (
            <span className="text-[12px] text-muted">
              {x(
                "নির্বাচিত দলের প্রতিটি ডিভাইসে তার ভাষায় যাবে। বন্ধ থাকলে শুধু অ্যাপের ভিতরে দেখাবে।",
                "Goes to every device in the audience, in each user's language. Off means in-app only.",
              )}
            </span>
          )}
        </div>
      </div>
      <div>
        <Btn
          icon="Send"
          st={submitting ? "disabled" : "default"}
          onClick={submit}
        >
          {submitting ? x("পাঠানো হচ্ছে", "Sending") : submitLabel}
        </Btn>
      </div>
    </div>
  );
}
