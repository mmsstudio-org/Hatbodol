// HatBodol — send proposal modal. The buyer picks an offer price,
// writes the exact meetup place (admin-configured suggestions are
// tap-to-fill chips, always editable), picks a preferred time from
// real calendar options in Asia/Dhaka, adds a short note and an
// optional contact. The risk switch must be on before sending.

"use client";

import { useModalA11y } from "@/components/ui/use-modal-a11y";
import { useOverlayExit } from "@/components/ui/use-overlay";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Btn,
  Chip,
  Field,
  Icon,
  Money,
  P,
  Switch,
} from "@/components/ui";
import { apiGet } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import { ModuleCover } from "@/components/ui/BookCover";
import FramedImage, { ImageFrame } from "@/components/FramedImage";
import {
  DEFAULT_MEETUP_POINTS,
  type MeetupPoint,
} from "@/lib/meetup-points";
import {
  customPreferredTime,
  preferredDateBounds,
  proposalTimeOptions,
} from "@/lib/proposal-times";
import { MAX_MEETUP_POINT_LENGTH } from "@/lib/proposal-rules";

export default function ProposalModal({
  title,
  module,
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
  module?: string;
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
  onSend: (
    meetupLabel: string,
    timeLabel: string,
    preferredTimeAt: string,
    risk: boolean,
  ) => void;
}) {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, onKeyDown } = useModalA11y(requestClose);
  const x = useT2();
  const lang = useLang();
  const [risk, setRisk] = useState(false);
  const [meetup, setMeetup] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  // Real calendar options for right now in Asia/Dhaka. Generated
  // once when the modal opens; the server stores the label with
  // its weekday and date.
  const timeOptions = useMemo(() => proposalTimeOptions(new Date()), []);
  const dateBounds = useMemo(() => preferredDateBounds(new Date()), []);
  const [timeId, setTimeId] = useState(timeOptions[0]?.id ?? "");
  const [customActive, setCustomActive] = useState(false);
  const [customDate, setCustomDate] = useState(dateBounds.min);
  const [customTime, setCustomTime] = useState("16:00");
  const selectedTime =
    timeOptions.find((o) => o.id === timeId) ?? timeOptions[0];
  const customResult = customPreferredTime(customDate, customTime);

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
    if (customActive) {
      if ("error" in customResult) {
        setLocalError(
          customResult.error === "past_date"
            ? x(
                "অতীতের তারিখ বেছে নেওয়া যাবে না। আজ বা পরের তারিখ দিন।",
                "That date is in the past. Choose today or a later date.",
              )
            : customResult.error === "too_far"
              ? x(
                  "সর্বোচ্চ এক মাস পরের তারিখ বেছে নেওয়া যাবে।",
                  "Please choose a date within one month.",
                )
              : customResult.error === "past_time"
                ? x(
                    "এই সময়টা পেরিয়ে গেছে। পরের কোনো সময় বেছে নিন।",
                    "That time has already passed. Choose a later time.",
                  )
                : x(
                    "তারিখ ও সময় দুটোই বেছে নিন।",
                    "Please choose both a date and a time.",
                  ),
        );
        return;
      }
      setLocalError(null);
      onSend(
        place,
        lang === "bn" ? customResult.bn : customResult.en,
        customResult.at,
        risk,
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
    onSend(
      place,
      lang === "bn" ? selectedTime.bn : selectedTime.en,
      selectedTime.at,
      risk,
    );
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      onKeyDown={onKeyDown}
      className={`overlay-enter fixed inset-0 z-50 flex items-end md:items-center justify-center ${closing ? "opacity-0 transition-opacity duration-200" : ""}`}
    >
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={() => requestClose()}
        className="absolute inset-0 bg-black/50"
      />
      <div className={`relative w-full md:w-auto md:max-w-xl max-h-[88vh] overflow-y-auto bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl ${closing ? "bottom-panel-exit" : "bottom-panel-enter"}`}>
        <div className="w-10 h-1 rounded-full bg-line mx-auto mt-2 md:hidden" />
        <div className="flex items-center justify-between px-5 h-14 border-b border-line">
          <h3 className="font-serif font-bold text-[17px]">
            {x("প্রস্তাব পাঠান", "Send proposal")}
          </h3>
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => requestClose()}
            className="cursor-pointer text-muted"
          >
            <Icon n="X" s={20} />
          </button>
        </div>
        <div className="p-5 grid gap-4">
          <div className="flex gap-3 items-center bg-surface2 rounded-lg p-2">
            <div className="w-16 shrink-0">
              {coverUrl ? (
                <FramedImage src={coverUrl} alt="" sizes="64px" className="rounded" />
              ) : (
                <ImageFrame className="rounded">
                  <ModuleCover module={module} title={title} small />
                </ImageFrame>
              )}
            </div>
            <div className="text-[13px] min-w-0">
              <div className="truncate font-medium">{title}</div>
              <div className="font-serif font-bold">
                <Money v={price} />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label={x("আপনার প্রস্তাব (টাকা)", "Your offer (BDT)")}>
              <input
                value={offer}
                onChange={(e) => setOffer(e.target.value)}
                inputMode="numeric"
                placeholder={lang === "bn" ? "৩০০" : "300"}
                className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
              />
            </Field>
          </div>

          <Field label={x("পছন্দের সময়", "Preferred time")}>
            <div className="grid gap-3">
              <div className="flex gap-1.5 flex-wrap">
                {timeOptions.map((o) => (
                  <Chip
                    key={o.id}
                    on={!customActive && selectedTime?.id === o.id}
                    onClick={() => {
                      setTimeId(o.id);
                      setCustomActive(false);
                      setLocalError(null);
                    }}
                  >
                    {lang === "bn" ? o.bn : o.en}
                  </Chip>
                ))}
              </div>
              <div
                className={`rounded-lg border p-3 grid gap-3 ${
                  customActive
                    ? "border-accent bg-accent-s"
                    : "border-line bg-surface2"
                }`}
              >
                <div className="flex items-center gap-2 text-[14px] font-medium">
                  <Icon n="CalendarClock" s={16} c="text-accent" />
                  {x("নিজের মতো তারিখ ও সময় বেছে নিন", "Choose your own date and time")}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1 text-[13px] text-muted">
                    {x("তারিখ", "Date")}
                    <input
                      type="date"
                      value={customDate}
                      min={dateBounds.min}
                      max={dateBounds.max}
                      onChange={(e) => {
                        setCustomDate(e.target.value);
                        setCustomActive(true);
                        setLocalError(null);
                      }}
                      className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] text-ink focus:border-accent"
                    />
                  </label>
                  <label className="grid gap-1 text-[13px] text-muted">
                    {x("সময়", "Time")}
                    <input
                      type="time"
                      value={customTime}
                      onChange={(e) => {
                        setCustomTime(e.target.value);
                        setCustomActive(true);
                        setLocalError(null);
                      }}
                      className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] text-ink focus:border-accent"
                    />
                  </label>
                </div>
                <p className="text-[12px] text-muted">
                  {customActive && !("error" in customResult)
                    ? lang === "bn"
                      ? customResult.bn
                      : customResult.en
                    : x(
                        "আজ থেকে সর্বোচ্চ এক মাস পরের তারিখ বেছে নেওয়া যাবে।",
                        "Choose any date from today up to one month ahead.",
                      )}
                </p>
              </div>
            </div>
          </Field>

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
