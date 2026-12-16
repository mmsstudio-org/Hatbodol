"use client";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";
import { useT2, num, useLang } from "@/lib/i18n";
import { Btn, Field, Icon, Modal } from "@/components/ui";

export function openSupport() {
  window.dispatchEvent(new Event("hb-support-open"));
}

const TYPES: [string, string, string, string][] = [
  ["account", "অ্যাকাউন্ট", "Account", "User"],
  ["listing", "লিস্টিং", "Listing", "BookOpen"],
  ["tutor", "টিউটর", "Tutor", "GraduationCap"],
  ["payment", "পেমেন্ট", "Payment", "HandCoins"],
  ["bug", "বাগ", "Bug", "CircleAlert"],
  ["other", "অন্যান্য", "Other", "CircleHelp"],
];

export default function SupportModal() {
  const x = useT2();
  const lang = useLang();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [type, setType] = useState("account");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    const on = () => { startedAt.current = Date.now(); setSent(false); setOpen(true); };
    window.addEventListener("hb-support-open", on);
    return () => window.removeEventListener("hb-support-open", on);
  }, []);

  if (!open) return null;
  const guest = !session?.user;
  const close = () => setOpen(false);
  const submit = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/support-requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, message, name, email, phone, website, startedAt: startedAt.current }),
      });
      if (!res.ok) throw new Error();
      setMessage("");
      setSent(true);
    } catch {
      toast.error(x("পাঠানো যায়নি, আবার চেষ্টা করুন", "Could not send, please retry"));
    } finally { setBusy(false); }
  };

  if (sent) {
    return (
      <Modal overlay title={x("সাহায্য চাই", "Need help")} onClose={close}
        foot={<div className="flex justify-end"><Btn v="primary" onClick={close}>{x("ঠিক আছে", "OK")}</Btn></div>}>
        <div className="grid justify-items-center gap-3 px-6 py-10 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-accent-s text-accent">
            <Icon n="CircleCheck" s={34} />
          </span>
          <div className="font-serif text-xl font-bold">{x("অনুরোধ পাঠানো হয়েছে", "Request sent")}</div>
          <p className="text-[14px] leading-relaxed text-muted">
            {x("ধন্যবাদ। আমরা দেখে উত্তর দেবো। জরুরি হলে আবার পাঠাতে পারো, তবে একই বার্তা বারবার পাঠিও না।",
               "Thank you. We will review and reply. Please do not send the same message repeatedly.")}
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal overlay title={x("সাহায্য চাই", "Need help")} onClose={close}
      foot={<div className="flex justify-end gap-2">
        <Btn v="secondary" onClick={close}>{x("ক্যানসেল", "Cancel")}</Btn>
        <Btn v="primary" icon="Send" st={busy || message.trim().length < 10 ? "disabled" : "default"} onClick={submit}>
          {busy ? x("পাঠানো হচ্ছে…", "Sending…") : x("পাঠান", "Send")}
        </Btn>
      </div>}>
      <div className="grid gap-5 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent-s text-accent">
            <Icon n="CircleHelp" s={26} />
          </span>
          <div className="grid gap-1">
            <div className="font-semibold text-[15px]">{x("কী সাহায্য লাগবে?", "How can we help?")}</div>
            <p className="text-[13.5px] leading-relaxed text-muted">
              {x("সমস্যাটা বেছে নিয়ে বিস্তারিত লিখো। আমরা দেখে উত্তর দেবো।",
                 "Pick a topic and describe the problem. We will review and reply.")}
            </p>
          </div>
        </div>

        <div className="grid gap-2">
          <div className="text-[13px] font-semibold">{x("ধরন", "Type")}</div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={x("ধরন", "Type")}>
            {TYPES.map(([v, bn, en, icon]) => {
              const active = type === v;
              return (
                <button key={v} type="button" role="radio" aria-checked={active}
                  onClick={() => setType(v)}
                  className={`grid min-h-11 justify-items-center gap-1 rounded-lg border px-2 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-accent bg-accent-s text-accent"
                      : "border-line bg-surface text-muted hover:border-accent hover:text-ink"
                  }`}>
                  <Icon n={icon} s={19} />
                  {x(bn, en)}
                </button>
              );
            })}
          </div>
        </div>

        {guest && (
          <div className="grid gap-3 rounded-lg border border-line bg-surface2 p-4">
            <Field label={x("নাম", "Name")}><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="w-full h-11 rounded-lg border border-line bg-surface px-3 text-[15px]" /></Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={x("ইমেইল", "Email")}><input value={email} onChange={(e) => setEmail(e.target.value)} maxLength={160} className="w-full h-11 rounded-lg border border-line bg-surface px-3 text-[15px]" /></Field>
              <Field label={x("ফোন", "Phone")}><input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} className="w-full h-11 rounded-lg border border-line bg-surface px-3 text-[15px]" /></Field>
            </div>
            <p className="text-[12.5px] text-muted">{x("ইমেইল বা ফোন যেকোনো একটা দিন, যাতে উত্তর দিতে পারি।", "Give an email or phone so we can reply.")}</p>
          </div>
        )}

        <Field label={`${x("বার্তা", "Message")} (${num(message.length, lang)}/${num(2000, lang)})`}>
          <textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
            rows={5}
            placeholder={x("সমস্যাটা বিস্তারিত লিখো, কমপক্ষে ১০ অক্ষর…", "Describe the problem in detail, at least 10 characters…")}
            className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[14.5px] leading-relaxed" />
        </Field>
        <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1}
          autoComplete="off" aria-hidden className="hidden" />
      </div>
    </Modal>
  );
}
