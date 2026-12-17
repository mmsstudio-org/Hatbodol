// HatBadal — support page shared types and card headers.

"use client";

import { Icon } from "@/components/ui";

export interface SupportInfo {
  paymentBn: string | null;
  paymentEn: string | null;
  verifyNoteBn: string | null;
  verifyNoteEn: string | null;
  paymentVerificationAvailable: boolean;
  methods: { label: string; number: string; name: string | null }[];
}

export interface Donor {
  id: string;
  name: string | null;
  createdAt: string;
}

export interface DonorsResponse {
  donors: Donor[];
}

export function InfoCard({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="bg-surface border border-line rounded-lg p-4 grid gap-2 content-start">
      <span className="w-11 h-11 rounded-lg bg-accent-s text-accent grid place-items-center">
        <Icon n={icon} s={22} />
      </span>
      <div className="font-semibold text-[15px]">{title}</div>
      <p className="text-[14px] text-muted leading-relaxed">{text}</p>
    </div>
  );
}

/** Shared card header: icon chip + title + subtitle. */
export function SectionHead({
  icon,
  title,
  sub,
}: {
  icon: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="flex items-center gap-2.5 px-4 pt-4 pb-3 border-b border-line">
      <span className="w-10 h-10 rounded-lg bg-accent-s text-accent grid place-items-center shrink-0">
        <Icon n={icon} s={20} />
      </span>
      <div className="min-w-0">
        <b className="text-[15px] block">{title}</b>
        {sub ? (
          <span className="text-[12.5px] text-muted block leading-snug">{sub}</span>
        ) : null}
      </div>
    </div>
  );
}
