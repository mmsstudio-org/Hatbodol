"use client";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Btn, Field, Switch } from "@/components/ui";
import { num, useLang, useT2 } from "@/lib/i18n";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import { DEFAULT_MARQUEE, MARQUEE_TEXT_LIMIT, type MarqueeConfig } from "@/lib/marquee-shared";
const inputCls = "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px]";
export default function MarqueeCard({ onNeedTwoFactor }: { onNeedTwoFactor: (retry: () => void) => void }) {
  const x = useT2();
  const lang = useLang();
  const counter = (v: string) => `${num(v.length, lang)}/${num(MARQUEE_TEXT_LIMIT, lang)}`;
  const [c, setC] = useState<MarqueeConfig | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { let dead = false;
    fetch("/api/admin/notifications/marquee").then(r => r.ok ? r.json() : null)
      .then(d => { if (!dead) setC(d?.marquee ?? DEFAULT_MARQUEE); })
      .catch(() => { if (!dead) setC(DEFAULT_MARQUEE); });
    return () => { dead = true; }; }, []);
  if (!c) return <p className="text-sm text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>;
  const set = (patch: Partial<MarqueeConfig>) => setC({ ...c, ...patch });
  const save = () => { setSaving(true);
    fetch("/api/admin/notifications/marquee", { method: "PATCH",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) { onNeedTwoFactor(save); return; }
        const d = await res.json().catch(() => null);
        if (!res.ok) throw new Error(d?.error ?? "save failed");
        toast.success(x("Marquee notice save হয়েছে", "Marquee notice saved"));
      }).catch((e) => toast.error(String(e?.message ?? e)))
      .finally(() => setSaving(false)); };
  const local = (v: string) => v ? v.slice(0, 16) : "";
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">{x("চালু করুন", "Enable")}</span>
        <Switch on={c.enabled} onChange={(v) => set({ enabled: v })}
          ariaLabel={x("Marquee চালু", "Enable marquee")} />
      </div>
      <Field label={`${x("লেখা (বাংলা)", "Text (Bangla)")} · ${counter(c.textBn)}`}
        hint={x(`সর্বোচ্চ ${num(MARQUEE_TEXT_LIMIT, lang)} অক্ষর`, `Up to ${MARQUEE_TEXT_LIMIT} characters`)}>
        <input className={inputCls} maxLength={MARQUEE_TEXT_LIMIT} value={c.textBn}
          onChange={(e) => set({ textBn: e.target.value })} />
      </Field>
      <Field label={`${x("লেখা (English)", "Text (English)")} · ${counter(c.textEn)}`}
        hint={x(`সর্বোচ্চ ${num(MARQUEE_TEXT_LIMIT, lang)} অক্ষর`, `Up to ${MARQUEE_TEXT_LIMIT} characters`)}>
        <input className={inputCls} maxLength={MARQUEE_TEXT_LIMIT} value={c.textEn}
          onChange={(e) => set({ textEn: e.target.value })} />
      </Field>
      <Field label={x("Link (ঐচ্ছিক)", "Link (optional)")}
        hint={x("Site-এর path যেমন /tutors অথবা https link", "Site path like /tutors or an https link")}>
        <input className={inputCls} value={c.link}
          onChange={(e) => set({ link: e.target.value })} />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label={x("গতি (সেকেন্ড)", "Speed (sec)")}>
          <input type="number" min={10} max={120} className={inputCls}
            value={c.speedSeconds}
            onChange={(e) => set({ speedSeconds: Number(e.target.value) })} />
        </Field>
        <Field label={x("শুরু (ঐচ্ছিক)", "Start (optional)")}>
          <input type="datetime-local" className={inputCls} value={local(c.startsAt)}
            onChange={(e) => set({ startsAt: e.target.value ? new Date(e.target.value).toISOString() : "" })} />
        </Field>
        <Field label={x("শেষ (ঐচ্ছিক)", "End (optional)")}>
          <input type="datetime-local" className={inputCls} value={local(c.endsAt)}
            onChange={(e) => set({ endsAt: e.target.value ? new Date(e.target.value).toISOString() : "" })} />
        </Field>
      </div>
      <div><Btn st={saving ? "disabled" : "default"} onClick={save}>
        {saving ? x("Save হচ্ছে…", "Saving…") : x("Save করুন", "Save")}</Btn></div>
    </div>
  );
}
