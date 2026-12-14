"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLang, useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import type { MarqueeConfig } from "@/lib/marquee-shared";
export default function MarqueeBar() {
  const lang = useLang(); const x = useT2();
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" &&
      sessionStorage.getItem("hb-marquee-dismissed") === "1",
  );
  const { data } = useQuery({ queryKey: ["site-info"],
    queryFn: () => apiGet<{ marquee?: MarqueeConfig | null }>("/api/site-info").catch(() => null),
    staleTime: 60_000 });
  const m = data?.marquee;
  if (!m || dismissed) return null;
  const text = (lang === "bn" ? m.textBn || m.textEn : m.textEn || m.textBn).trim();
  if (!text) return null;
  const inner = (
    <span className="marquee-track" style={{ animationDuration: `${m.speedSeconds}s` }}>
      {[0, 1].map((i) => (
        <span key={i} className="marquee-item" aria-hidden={i === 1}>
          <Icon n="BellRing" s={14} /> {text}
        </span>
      ))}
    </span>
  );
  return (
    <div className="marquee-bar" role="region" aria-label={x("ঘোষণা", "Announcement")}>
      {m.link ? (
        m.link.startsWith("/") ? <Link href={m.link} className="marquee-viewport">{inner}</Link>
        : <a href={m.link} target="_blank" rel="noopener noreferrer" className="marquee-viewport">{inner}</a>
      ) : <div className="marquee-viewport">{inner}</div>}
      <button type="button" className="marquee-close"
        aria-label={x("বন্ধ করুন", "Dismiss")}
        onClick={() => { sessionStorage.setItem("hb-marquee-dismissed", "1"); setDismissed(true); }}>
        <Icon n="X" s={14} />
      </button>
    </div>
  );
}
