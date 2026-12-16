"use client";

import type { ReactNode } from "react";
import { useLang, useT2 } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { cx } from "./base";
import { TRUST_RULE_BN, TRUST_RULE_EN } from "@/lib/trust";

const tone = {
  ok: "bg-ok-s text-ok",
  warn: "bg-warn-s text-warn",
  bad: "bg-bad-s text-bad",
  info: "bg-info-s text-info",
  mute: "bg-surface2 text-muted",
  acc: "bg-accent-s text-accent",
};

export const Badge = ({
  t = "mute",
  icon,
  title,
  children,
}: {
  t?: keyof typeof tone;
  icon?: string;
  title?: string;
  children: ReactNode;
}) => (
  <span
    title={title}
    className={cx(
      "inline-flex w-fit max-w-full items-center gap-1 rounded-[4px] px-2 min-h-7 py-0.5 text-[13px] leading-normal font-semibold break-words",
      tone[t],
    )}
  >
    {icon && <Icon n={icon} s={12} />}
    {children}
  </span>
);

export const STATUS: Record<
  string,
  [keyof typeof tone, string, string, string]
> = {
  active: ["ok", "সক্রিয়", "Active", "CircleCheck"],
  reserved: ["warn", "রিজার্ভড", "Reserved", "Lock"],
  sold: ["mute", "বিক্রি হয়েছে", "Sold", "BadgeCheck"],
  assumed: ["mute", "বিক্রি ধরা হয়েছে", "Assumed Sold", "Clock"],
  expired: ["bad", "মেয়াদ শেষ", "Expired", "CalendarX"],
  review: ["info", "পর্যালোচনায়", "Under Review", "Hourglass"],
  assumed_sold: ["mute", "বিক্রি ধরা হয়েছে", "Assumed Sold", "Clock"],
  hidden: ["mute", "লুকানো", "Hidden", "EyeOff"],
  rejected: ["bad", "অনুমোদিত হয়নি", "Not approved", "CircleAlert"],
};

export const Status = ({ k }: { k: string }) => {
  const l = useLang();
  const item = STATUS[k] ?? STATUS.active;
  const [t, bn, en, ic] = item;
  return (
    <Badge t={t} icon={ic}>
      {l === "bn" ? bn : en}
    </Badge>
  );
};

export const Cond = ({ k }: { k: "new" | "good" | "fair" }) => {
  const x = useT2();
  const m = {
    new: [x("নতুনের মতো", "Like new"), "ok"],
    good: [x("ভালো", "Good"), "info"],
    fair: [x("মোটামুটি", "Fair"), "warn"],
  } as const;
  return <Badge t={m[k][1] as keyof typeof tone}>{m[k][0]}</Badge>;
};

export const PhoneVerifiedBadge = ({
  verified,
  showUnverified = false,
}: {
  verified: boolean;
  showUnverified?: boolean;
}) => {
  const x = useT2();
  if (!verified && !showUnverified) return null;
  return (
    <Badge t={verified ? "ok" : "warn"} icon="Phone">
      {verified
        ? x("ফোন যাচাইকৃত", "Phone verified")
        : x("ফোন যাচাই হয়নি", "Phone unverified")}
    </Badge>
  );
};

/** Trusted / New seller badge. The server computes `trusted`
 *  (confirmed deals + verified phone + account age, see
 *  src/lib/trust.ts); this only renders it, with the rule as a
 *  tooltip so nobody has to guess what trusted means. */
export const SellerTrustBadge = ({ trusted }: { trusted: boolean }) => {
  const x = useT2();
  return (
    <Badge
      t={trusted ? "ok" : "warn"}
      icon={trusted ? "ShieldCheck" : "Sparkles"}
      title={x(TRUST_RULE_BN, TRUST_RULE_EN)}
    >
      {trusted
        ? x("বিশ্বস্ত বিক্রেতা", "Trusted seller")
        : x("নতুন বিক্রেতা", "New seller")}
    </Badge>
  );
};
