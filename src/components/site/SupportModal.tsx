"use client";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";
import { useT2, num, useLang } from "@/lib/i18n";
import { Btn, Field, Modal, NativeSelect } from "@/components/ui";

export function openSupport() {
  window.dispatchEvent(new Event("hb-support-open"));
}

const TYPES: [string, string, string][] = [
  ["account", "অ্যাকাউন্ট", "Account"],
  ["listing", "লিস্টিং", "Listing"],
  ["tutor", "টিউটর", "Tutor"],
  ["payment", "পেমেন্ট", "Payment"],
  ["bug", "বাগ", "Bug"],
  ["other", "অন্যান্য", "Other"],
];

export default function SupportModal() {
  const x = useT2();
  const lang = useLang();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("account");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    const on = () => { startedAt.current = Date.now(); setOpen(true); };
    window.addEventListener("hb-support-open", on);
    return () => window.removeEventListener("hb-support-open", on);
  }, []);

  if (!open) return null;
  const guest = !session?.user;
  const submit = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/support-requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, message, name, email, phone, website, startedAt: startedAt.current }),
      });
      if (!res.ok) throw new Error();
      toast.success(x("সাহায্যের অনুরোধ পাঠানো হয়েছে", "Support request sent"));
      setMessage(""); setOpen(false);
    } catch {
      toast.error(x("পাঠানো যায়নি, আবার চেষ্টা করুন", "Could not send, please retry"));
    } finally { setBusy(false); }
  };

  return (
    <Modal overlay title={x("সাহায্য চাই", "Need help")} onClose={() => setOpen(false)}
      foot={<div className="flex justify-end gap-2">
        <Btn onClick={() => setOpen(false)}>{x("ক্যানসেল", "Cancel")}</Btn>
        <Btn v="primary" st={busy || message.trim().length < 10 ? "disabled" : "default"} onClick={submit}>
          {x("পাঠান", "Send")}
        </Btn>
      </div>}>
      <div className="grid gap-3 p-5">
        <Field label={x("ধরন", "Type")}>
          <NativeSelect value={type} onChange={setType}
            options={TYPES.map(([v, bn, en]) => ({ value: v, label: x(bn, en) }))} />
        </Field>
        {guest && <>
          <Field label={x("নাম", "Name")}><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="w-full h-11 rounded-lg border border-line bg-surface px-3 text-[15px]" /></Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label={x("ইমেইল", "Email")}><input value={email} onChange={(e) => setEmail(e.target.value)} maxLength={160} className="w-full h-11 rounded-lg border border-line bg-surface px-3 text-[15px]" /></Field>
            <Field label={x("ফোন", "Phone")}><input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} className="w-full h-11 rounded-lg border border-line bg-surface px-3 text-[15px]" /></Field>
          </div>
          <p className="text-[12.5px] text-muted">{x("ইমেইল বা ফোন যেকোনো একটা দিন, যাতে উত্তর দিতে পারি।", "Give an email or phone so we can reply.")}</p>
        </>}
        <Field label={`${x("বার্তা", "Message")} (${num(message.length, lang)}/${num(2000, lang)})`}>
          <textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
            rows={5} className="w-full rounded-md border border-line bg-surface px-3 py-2 text-[14px]" />
        </Field>
        <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1}
          autoComplete="off" aria-hidden className="hidden" />
      </div>
    </Modal>
  );
}
