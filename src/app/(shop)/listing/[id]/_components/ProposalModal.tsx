// HatBodol — send proposal modal. The buyer picks an offer price,
// writes the exact meetup place (admin-configured suggestions are
// tap-to-fill chips, always editable), picks a preferred time from
// real calendar options in Asia/Dhaka, adds a short note and an
// optional contact. The risk switch must be on before sending.

"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookCover,
  Btn,
  Chip,
  Field,
  Icon,
  NativeSelect,
  P,
  Switch,
} from "@/components/ui";
import { apiGet } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import {
  DEFAULT_MEETUP_POINTS,
  type MeetupPoint,
} from "@/lib/meetup-points";
import { proposalTimeOptions } from "@/lib/proposal-times";
import { MAX_MEETUP_POINT_LENGTH } from "@/lib/proposal-rules";

export default function ProposalModal({
  title,
  price,
  coverUrl,
  offer,
  setOffer,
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
  const [risk, setRisk] = useState(false);
  const [meetup, setMeetup] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  // Real calendar options for right now in Asia/Dhaka. Generated
  // once when the modal opens; the server stores the label with
  // its weekday and date.
  const timeOptions = useMemo(() => proposalTimeOptions(new Date()), []);
  const [timeId, setTimeId] = useState(timeOptions[0]?.id ?? "");
  const selectedTime =
    timeOptions.find((o) => o.id === timeId) ?? timeOptions[0];

  // Admin-configured meetup suggestions. The free-text input works
  // with or without them; on a load failure the seeded defaults are
  // shown so the buyer is never trapped.
  const { data: pointsData } = useQuery({
    queryKey: ["meetup-points"],
    queryFn: () =>
      apiGet<{ points: MeetupPoint[] }>("/api/meetup-points").catch(
        () => ({ points: DEFAULT_MEETUP_POINTS }),
      ),
    staleTime: 5 * 60 * 1000,
  });
  const points = pointsData?.points ?? [];

  const send = () => {
    const place = meetup.trim();
    if (!place) {
      setLocalError(
        x(
          "সাক্ষাতের জায়গাটি লিখুন। পরামর্শ থেকে বেছে নিলেও চলবে।",
          "Please write the meetup place, or tap a suggestion.",
        ),
      );
      return;
    }
    if (place.length > MAX_MEETUP_POINT_LENGTH) {
      setLocalError(
        x(
          "জায়গার নামটা একটু ছোট করে লিখুন।",
          "Please keep the place name a little shorter.",
        ),
      );
      return;
    }
    if (!selectedTime) {
      setLocalError(
        x("পছন্দের সময় বেছে নিন।", "Please choose a preferred time."),
      );
      return;
    }
    setLocalError(null);
    onSend(place, lang === "bn" ? selectedTime.bn : selectedTime.en, risk);
  };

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
                value={selectedTime?.id ?? ""}
                onChange={setTimeId}
                options={timeOptions.map((o) => ({
                  value: o.id,
                  label: lang === "bn" ? o.bn : o.en,
                }))}
              />
            </Field>
          </div>

          <div>
            <Field label={x("সাক্ষাতের স্থান", "Meetup place")}>
              <input
                value={meetup}
                maxLength={MAX_MEETUP_POINT_LENGTH}
                onChange={(e) => {
                  setMeetup(e.target.value);
                  setLocalError(null);
                }}
                placeholder={x(
                  "ঠিক কোন জায়গায় দেখা হবে লিখুন",
                  "Write the exact place to meet",
                )}
                className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </Field>
            {points.length > 0 && (
              <>
                <div className="flex gap-1.5 flex-wrap mt-2">
                  {points.map((m) => {
                    const label = lang === "bn" ? m.bn : m.en;
                    return (
                      <Chip
                        key={`${m.bn}|${m.en}`}
                        on={meetup.trim() === label}
                        onClick={() => {
                          setMeetup(label);
                          setLocalError(null);
                        }}
                      >
                        {label}
                      </Chip>
                    );
                  })}
                </div>
                <p className="text-[12px] text-muted mt-1">
                  {x(
                    "পরামর্শে চাপ দিলে ঘরটি ভরে যাবে, তারপর নিজের মতো বদলে নিতে পারবেন।",
                    "Tap a suggestion to fill the box, then edit it as you like.",
                  )}
                </p>
              </>
            )}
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

          <div className="flex items-center gap-3 min-h-[44px] text-[14px]">
            <Switch on={risk} onChange={setRisk} />
            <span>
              {x(
                "ঝুঁকি বুঝেছি: সামনে দেখে নগদে নেব, অগ্রিম দেব না",
                "I understand: inspect and pay cash, no advance",
              )}
            </span>
          </div>

          {(localError || error) && (
            <p className="text-[13px] text-bad">{localError ?? error}</p>
          )}

          <Btn
            full
            size="lg"
            st={sending || !risk ? "disabled" : "default"}
            onClick={() => !sending && risk && send()}
          >
            {sending ? x("পাঠানো হচ্ছে", "Sending") : x("পাঠান", "Send")}
          </Btn>
        </div>
      </div>
    </div>
  );
}
