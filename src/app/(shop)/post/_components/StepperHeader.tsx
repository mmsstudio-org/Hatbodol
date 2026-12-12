"use client";

import { useT2, type Bi } from "@/lib/i18n";
import { P } from "@/components/ui";

export default function StepperHeader({
  steps,
  step,
}: {
  steps: Bi[];
  step: number;
}) {
  const x = useT2();
  return (
    <>
      <div className="flex gap-1 mb-2">
        {steps.map((s, i) => (
          <div key={s[1]} className="flex-1">
            <div
              className={`h-1 rounded-full ${
                i < step - 1 ? "bg-accent" : i === step - 1 ? "bg-accent/40" : "bg-line"
              }`}
            />
            <div
              className={`text-[12px] mt-1 hidden sm:block ${
                i === step - 1 ? "font-semibold" : "text-muted"
              }`}
            >
              {x(s[0], s[1])}
            </div>
          </div>
        ))}
      </div>
      <div className="text-[12px] text-muted mb-5 sm:hidden">
        <P v={step} />/<P v={5} /> · {x(steps[step - 1][0], steps[step - 1][1])}
      </div>
    </>
  );
}
