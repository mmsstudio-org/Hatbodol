"use client";

import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { cx, P, Tx } from "./base";

export function Stepper({ step = 2 }: { step?: number }) {
  const x = useT2();
  const s = [
    x("প্রস্তাব", "Proposal"),
    x("গৃহীত", "Accepted"),
    x("রিজার্ভড", "Reserved"),
    x("সাক্ষাৎ", "Meetup"),
    x("সম্পন্ন", "Done"),
  ];
  return (
    <ol className="flex items-start">
      {s.map((label, i) => (
        <li
          key={label}
          className="flex-1 flex flex-col items-center relative text-center"
        >
          {i > 0 && (
            <span
              className={cx(
                "absolute top-3 right-1/2 w-full h-px",
                i <= step ? "bg-accent" : "bg-line",
              )}
            />
          )}
          <span
            className={cx(
              "relative z-10 w-6 h-6 rounded-full grid place-items-center text-[12px] border",
              i < step
                ? "bg-accent text-accent-c border-accent"
                : i === step
                  ? "bg-surface border-accent text-accent border-2"
                  : "bg-surface border-line text-muted",
            )}
          >
            {i < step ? <Icon n="Check" s={13} /> : <P v={i + 1} />}
          </span>
          <span
            className={cx(
              "text-[12px] mt-1",
              i <= step ? "text-ink font-medium" : "text-muted",
            )}
          >
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

export const Countdown = ({
  h = 47,
  m = 12,
  warn,
}: {
  h?: number;
  m?: number;
  warn?: boolean;
}) => (
  <div
    className={cx(
      "inline-flex items-center gap-2 px-3 h-9 rounded-lg border text-[14px] font-semibold",
      warn ? "bg-warn-s text-warn border-warn-b" : "bg-surface2 border-line",
    )}
  >
    <Icon n="Timer" s={16} />
    <span className="tabular-nums">
      <P v={h} />:<P v={String(m).padStart(2, "0")} />{" "}
      <Tx bn="ঘণ্টা বাকি" en="h left" />
    </span>
    <span className="text-[12px] text-muted font-normal">
      / <P v={72} />h
    </span>
  </div>
);
