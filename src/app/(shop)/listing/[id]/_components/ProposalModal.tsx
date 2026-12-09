// HatBodol — send proposal modal. The buyer picks an offer price,
// a meetup point, a preferred time, a short note and an optional
// contact. The risk checkbox must be ticked before sending.

"use client";

import { useState } from "react";
import {
  BookCover,
  Btn,
  Chip,
  Field,
  Icon,
  NativeSelect,
  P,
} from "@/components/ui";
import { useT2, useLang, type Bi } from "@/lib/i18n";

const MEETUPS: Bi[] = [
  ["কলেজ গেট", "College Gate"],
  ["লাইব্রেরি", "Library"],
  ["ক্যাম্পাস গেট", "Campus Gate"],
  ["টাউন হল", "Town Hall"],
];

const TIMES: [string, Bi][] = [
  ["today-6", ["আজ সন্ধ্যা ৬টা", "Today 6pm"]],
  ["tomorrow-4", ["কাল বিকাল ৪টা", "Tomorrow 4pm"]],
  ["sat-10", ["শনিবার সকাল ১০টা", "Saturday 10am"]],
];

export default function ProposalModal({
  title,
  price,
  coverUrl,
  offer,
  setOffer,
  time,
  setTime,
  meetup,
  setMeetup,
  note,
  setNote,
  contact,
  setContact,
  sending,
  error,
  onClose,
  onSend,
}: {
  title: string;
  price: number;
  coverUrl: string | null;
  offer: string;
  setOffer: (v: string) => void;
  time: string;
  setTime: (v: string) => void;
  meetup: number;
  setMeetup: (i: number) => void;
  note: string;
  setNote: (v: string) => void;
  contact: string;
  setContact: (v: string) => void;
  sending: boolean;
  error: string | null;
  onClose: () => void;
  onSend: (meetupLabel: string, timeLabel: string, risk: boolean) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const bi = (b: Bi) => x(b[0], b[1]);
  const [risk, setRisk] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onClose}
        className="absolute inset-0 bg-ink/45"
      />
      <div className="relative w-full md:w-auto md:max-w-xl max-h-[88vh] overflow-y-auto bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl">
        <div className="w-10 h-1 rounded-full bg-line mx-auto mt-2 md:hidden" />
        <div className="flex items-center justify-between px-5 h-14 border-b border-line">
          <h3 className="font-serif font-bold text-[17px]">
            {x("প্রস্তাব পাঠান", "Send proposal")}
          </h3>
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={onClose}
            className="cursor-pointer text-muted"
          >
            <Icon n="X" s={20} />
          </button>
        </div>
        <div className="p-5 grid gap-4">
          <div className="flex gap-3 items-center bg-surface2 rounded-lg p-2">
            <div className="w-14 h-10 rounded overflow-hidden shrink-0">
              {coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <BookCover title={title} small />
              )}
            </div>
            <div className="text-[13px] min-w-0">
              <div className="truncate font-medium">{title}</div>
              <div className="font-serif font-bold">
                ৳<P v={price} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={x("আপনার প্রস্তাব (৳)", "Your offer (৳)")}>
              <input
                value={offer}
                onChange={(e) => setOffer(e.target.value)}
                inputMode="numeric"
                placeholder={lang === "bn" ? "৩০০" : "300"}
                className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </Field>
            <Field label={x("পছন্দের সময়", "Preferred time")}>
              <NativeSelect
                value={time}
                onChange={setTime}
                options={TIMES.map(([v, label]) => ({
                  value: v,
                  label: x(label[0], label[1]),
                }))}
              />
            </Field>
          </div>

          <div>
            <div className="text-[13px] font-medium mb-1">
              {x("সাক্ষাতের স্থান", "Meetup point")}
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {MEETUPS.map((m, i) => (
                <Chip key={m[1]} on={meetup === i} onClick={() => setMeetup(i)}>
                  {bi(m)}
                </Chip>
              ))}
            </div>
          </div>

          <Field label={x("ছোট নোট", "Short note")}>
            <textarea
              value={note}
              maxLength={140}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder={x("বইটা এখনো আছে?", "Is the book still there?")}
              className="w-full p-3 rounded-lg bg-surface border border-line outline-none text-[15px] resize-none focus:border-accent"
            />
            <div className="text-right text-[12px] text-muted">
              <P v={note.length} />/<P v={140} />
            </div>
          </Field>

          <Field
            label={x(
              "যোগাযোগ (ঐচ্ছিক, গ্রহণ হলে দেখাবে)",
              "Contact (optional, shown after accept)",
            )}
          >
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="01XXX-XXXXXX"
              className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </Field>

          <label className="flex items-center gap-2 min-h-[44px] cursor-pointer text-[14px]">
            <input
              type="checkbox"
              checked={risk}
              onChange={(e) => setRisk(e.target.checked)}
              className="w-5 h-5 accent-[var(--accent)]"
            />
            {x(
              "ঝুঁকি বুঝেছি: সামনে দেখে নগদে নেব, অগ্রিম দেব না",
              "I understand: inspect and pay cash, no advance",
            )}
          </label>

          {error && (
            <p className="text-[13px] text-bad">{error}</p>
          )}

          <Btn
            full
            size="lg"
            st={sending || !risk ? "disabled" : "default"}
            onClick={() =>
              !sending &&
              risk &&
              onSend(
                bi(MEETUPS[meetup]),
                bi(TIMES.find(([v]) => v === time)?.[1] ?? TIMES[1][1]),
                risk,
              )
            }
          >
            {sending ? x("পাঠানো হচ্ছে", "Sending") : x("পাঠান", "Send")}
          </Btn>
        </div>
      </div>
    </div>
  );
}
