"use client";

import {
  Book,
  Btn,
  Check,
  Chip,
  Field,
  Icon,
  NativeSelect,
  P,
  type Listing,
} from "@/components/ui";
import { useT2, useLang, type Bi } from "@/lib/i18n";

const MEETUPS: Bi[] = [
  ["কলেজ গেট", "College Gate"],
  ["লাইব্রেরি", "Library"],
  ["ক্যাম্পাস গেট", "Campus Gate"],
  ["টাউন হল", "Town Hall"],
];

export default function ProposalModal({
  d,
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
  onClose,
  onSend,
}: {
  d: Listing;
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
  onClose: () => void;
  onSend: () => void;
}) {
  const x = useT2();
  const lang = useLang();
  const bi = (b: Bi) => x(b[0], b[1]);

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
              <Book title="" i={d.i} small />
            </div>
            <div className="text-[13px] min-w-0">
              <div className="truncate font-medium">{d.t}</div>
              <div className="font-serif font-bold">
                ৳<P v={d.p} />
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
                options={[
                  { value: "today-6", label: x("আজ সন্ধ্যা ৬টা", "Today 6pm") },
                  { value: "tomorrow-4", label: x("কাল বিকাল ৪টা", "Tomorrow 4pm") },
                  { value: "sat-10", label: x("শনিবার সকাল ১০টা", "Saturday 10am") },
                ]}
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

          <Check
            on
            label={x(
              "ঝুঁকি বুঝেছি: সামনে দেখে নগদে নেব, অগ্রিম দেব না",
              "I understand: inspect and pay cash, no advance",
            )}
          />

          <Btn full size="lg" onClick={onSend}>
            {x("পাঠান", "Send")}
          </Btn>
        </div>
      </div>
    </div>
  );
}
