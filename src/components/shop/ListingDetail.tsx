"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT2, useLang, num, type Bi } from "@/lib/i18n";
import { LISTINGS, getListing } from "@/lib/data";
import {
  Avatar,
  Banner,
  Book,
  Btn,
  Check,
  Chip,
  Cond,
  Field,
  Icon,
  ListingCard,
  Modal,
  NativeSelect,
  P,
  Price,
  Status,
  Verif,
  type L,
} from "@/components/ui";

const MEETUPS: Bi[] = [
  ["কলেজ গেট", "College Gate"],
  ["লাইব্রেরি", "Library"],
  ["ক্যাম্পাস গেট", "Campus Gate"],
  ["টাউন হল", "Town Hall"],
];

export default function ListingDetail({ id }: { id: string }) {
  const x = useT2();
  const lang = useLang();
  const d = getListing(id);

  const [slide, setSlide] = useState(0);
  const [fav, setFav] = useState(false);
  const [modal, setModal] = useState<null | "proposal" | "report">(null);
  const [toast, setToast] = useState<string | null>(null);
  const [offer, setOffer] = useState("");
  const [meetup, setMeetup] = useState(1);
  const [time, setTime] = useState("tomorrow-4");
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");
  const [reportReason, setReportReason] = useState(0);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  if (!d) {
    return (
      <div className="max-w-xl mx-auto p-6 text-center grid gap-3 justify-items-center py-24">
        <div className="font-serif font-bold text-[56px] text-accent">
          <P v={404} />
        </div>
        <p className="text-muted">
          {x(
            "বিজ্ঞাপনটি পাওয়া যায়নি, বা সরিয়ে নেওয়া হয়েছে।",
            "This listing was not found or has been removed.",
          )}
        </p>
        <Link
          href="/listings"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
        >
          {x("বইয়ের তালিকায় ফিরুন", "Back to listings")}
        </Link>
      </div>
    );
  }

  const bi = (b: Bi) => x(b[0], b[1]);
  const disabled = d.status === "sold" || d.status === "expired";
  const similar = LISTINGS.filter((l) => l.id !== d.id).slice(0, 4);

  const sendProposal = () => {
    setModal(null);
    setToast(x("প্রস্তাব পাঠানো হয়েছে", "Proposal sent"));
  };

  const specs: [string, React.ReactNode][] = [
    [x("শ্রেণি / পরীক্ষা", "Class / Exam"), x(d.cat[0], d.cat[1])],
    [x("সংস্করণ", "Edition"), x(d.edition[0], d.edition[1])],
    [x("অবস্থা", "Condition"), <Cond key="c" k={d.c} />],
    [
      x("এলাকা", "Area"),
      <span key="a" className="inline-flex items-center gap-1">
        <Icon n="MapPin" s={14} />
        {bi(d.area)}
      </span>,
    ],
    [x("পোস্ট", "Posted"), bi(d.ago)],
  ];

  return (
    <div className="max-w-[1160px] mx-auto w-full p-4 md:p-6">
      <nav className="text-[13px] text-muted mb-3">
        <Link href="/listings" className="hover:text-accent">
          {x("বই", "Books")}
        </Link>
        <span> / {x(d.cat[0], d.cat[1])}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-8">
        {/* Gallery */}
        <div className="grid gap-3">
          <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-line">
            <Book title={d.t} i={slide} />
            <button
              type="button"
              aria-label={x("পছন্দ", "Favourite")}
              onClick={() => setFav((v) => !v)}
              className="absolute top-3 right-3 w-10 h-10 rounded-full bg-surface/90 border border-line grid place-items-center cursor-pointer"
            >
              <Icon n="Heart" s={18} c={fav ? "fill-bad text-bad" : ""} />
            </button>
            <span className="absolute bottom-3 right-3 text-[12px] bg-ink text-bg px-2 rounded-full">
              <P v={slide + 1} />/<P v={4} />
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSlide(i)}
                className={`aspect-[4/3] rounded-lg overflow-hidden border cursor-pointer ${
                  slide === i ? "border-accent border-2" : "border-line"
                }`}
              >
                <Book title="" i={i} small />
              </button>
            ))}
          </div>
          <div className="bg-surface border border-line rounded-lg p-4 hidden lg:block">
            <h3 className="font-semibold mb-1">{x("বিবরণ", "Description")}</h3>
            <p className="text-[15px] text-muted">{x(d.desc[0], d.desc[1])}</p>
          </div>
        </div>

        {/* Info */}
        <div className="grid gap-4 content-start">
          <div className="flex gap-3 items-start">
            <div className="flex-1 min-w-0">
              <h1 className="font-serif font-bold text-[26px] md:text-[30px] leading-tight">
                {d.t}
              </h1>
              <div className="text-muted">{d.a}</div>
            </div>
            <Status k={d.status} />
          </div>

          <Price p={d.p} o={d.o} big />
          {d.o && (
            <div className="text-[14px] text-accent">
              {x(
                `নতুন দামের চেয়ে ৳${num(d.o - d.p, "bn")} সাশ্রয়`,
                `Saves ৳${d.o - d.p} vs new`,
              )}
            </div>
          )}

          {d.status === "reserved" && (
            <Banner
              t="info"
              icon="Lock"
              title={x("অন্য কারো জন্য রিজার্ভ করা", "Reserved for someone else")}
            >
              {x(
                "৭২ ঘণ্টার মধ্যে বিক্রি না হলে আবার খুলে দেওয়া হতে পারে।",
                "May reopen if the deal does not complete within 72 hours.",
              )}
            </Banner>
          )}
          {d.status === "sold" && (
            <Banner t="info" icon="BadgeCheck">
              {x("বইটি বিক্রি হয়ে গেছে।", "This book has been sold.")}
            </Banner>
          )}

          <div className="bg-surface border border-line rounded-lg p-4">
            {specs.map(([l, v], i) => (
              <div
                key={i}
                className="flex justify-between py-2 border-b border-dashed border-line text-[14px] last:border-0"
              >
                <span className="text-muted">{l}</span>
                <span className="font-medium text-right">{v}</span>
              </div>
            ))}
          </div>

          <div className="bg-surface border border-line rounded-lg p-4 flex items-center gap-3">
            <Avatar n={x(d.sellerName[0], d.sellerName[1])} s={48} />
            <div className="flex-1">
              <b>{x(d.sellerName[0], d.sellerName[1])}</b>
              <div className="text-[13px] text-muted">
                {lang === "bn"
                  ? `${d.sellerDeals}টি নিশ্চিত লেনদেন`
                  : `${d.sellerDeals} confirmed deals`}
              </div>
            </div>
            <Verif lv={d.sellerLevel} />
          </div>

          <div className="lg:hidden bg-surface border border-line rounded-lg p-4">
            <h3 className="font-semibold mb-1">{x("বিবরণ", "Description")}</h3>
            <p className="text-[15px] text-muted">{x(d.desc[0], d.desc[1])}</p>
          </div>

          <div className="flex gap-2">
            <Btn
              size="lg"
              icon="Send"
              full
              st={disabled ? "disabled" : "default"}
              onClick={() => !disabled && setModal("proposal")}
            >
              {x("প্রস্তাব পাঠান", "Send proposal")}
            </Btn>
            <Btn
              size="lg"
              v="secondary"
              icon="Share2"
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(window.location.href).catch(() => {});
                }
                setToast(x("লিংক কপি হয়েছে", "Link copied"));
              }}
            >
              {x("শেয়ার", "Share")}
            </Btn>
          </div>

          <Banner title={x("নিরাপদ লেনদেন", "Safe dealing")}>
            {x(
              "নাম, ঠিকানা ও ফোন গ্রহণ করার আগে দেখানো হয় না। সামনা-সামনি দেখে নগদে লেনদেন করুন।",
              "Contact stays hidden until accepted. Meet in person and pay cash.",
            )}
          </Banner>

          <button
            type="button"
            onClick={() => setModal("report")}
            className="text-[13px] text-muted underline flex gap-1 items-center cursor-pointer"
          >
            <Icon n="Flag" s={14} />
            {x("এই বিজ্ঞাপন রিপোর্ট করুন", "Report this listing")}
          </button>
        </div>
      </div>

      {/* Similar */}
      <section className="mt-10">
        <h2 className="font-serif font-bold text-[20px] mb-4">
          {x("একই রকম বই", "Similar books")}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {similar.map((l: L) => (
            <ListingCard key={l.id} d={l} href={`/listing/${l.id}`} />
          ))}
        </div>
      </section>

      {/* Mobile sticky action could be added; inline button above is enough */}

      {modal === "proposal" && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setModal(null)}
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
                onClick={() => setModal(null)}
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

              <Btn full size="lg" onClick={sendProposal}>
                {x("পাঠান", "Send")}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {modal === "report" && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setModal(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full max-w-md">
            <Modal
              title={x("বিজ্ঞাপন রিপোর্ট করুন", "Report listing")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setModal(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    onClick={() => {
                      setModal(null);
                      setToast(x("রিপোর্ট জমা হয়েছে", "Report submitted"));
                    }}
                  >
                    {x("রিপোর্ট", "Report")}
                  </Btn>
                </>
              }
            >
              {[
                x("দাম সন্দেহজনক", "Suspicious price"),
                x("ফোন/ঠিকানা আছে", "Phone/address present"),
                x("নকল বই", "Fake book"),
                x("নিরাপত্তা সমস্যা", "Safety issue"),
              ].map((r, i) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setReportReason(i)}
                  className="flex gap-2 items-center min-h-9 text-left cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-full border ${
                      reportReason === i
                        ? "border-accent border-[6px]"
                        : "border-muted"
                    }`}
                  />
                  {r}
                </button>
              ))}
            </Modal>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}