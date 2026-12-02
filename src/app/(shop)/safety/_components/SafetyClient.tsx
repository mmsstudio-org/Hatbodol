"use client";

import { useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Banner, Btn, Icon, Modal, P } from "@/components/ui";

export default function SafetyClient() {
  const x = useT2();
  const [report, setReport] = useState(false);
  const tips: [string, string][] = [
    ["জনসমাগমের জায়গায় দেখা করুন", "Meet in public places"],
    ["বই দেখে নগদে দিন, অগ্রিম নয়", "Inspect and pay cash, never advance"],
    [
      "সন্দেহ হলে বন্ধুকে জানান, ৯৯৯-এ কল করুন",
      "If unsure, tell a friend or call 999",
    ],
  ];
  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[680px] grid gap-4">
      <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
        {x("নিরাপত্তা নির্দেশিকা", "Safety Guide")}
      </h1>

      <Banner t="ok" title={x("নিরাপদ লেনদেন", "Safe dealing")}>
        {x(
          "হাতবদল শুধু যোগাযোগ করিয়ে দেয়; লেনদেনের দায় আপনার।",
          "HatBodol only connects people; the deal is your responsibility.",
        )}
      </Banner>

      {tips.map((t, i) => (
        <div
          key={t[0]}
          className="bg-surface border border-line rounded-lg p-4 flex gap-3 items-start"
        >
          <span className="font-serif font-bold text-accent text-[20px]">
            <P v={i + 1} />
          </span>
          <span>{x(t[0], t[1])}</span>
        </div>
      ))}

      <div className="bg-surface border border-line rounded-lg p-4">
        <b>{x("শর্তাবলি", "Terms")}</b>
        <ul className="list-disc ml-5 text-[14px] mt-1">
          <li>{x("শুধু নিজের বই বিক্রি করুন", "Sell only your own books")}</li>
          <li>{x("ভুয়া বা নকল বই নিষিদ্ধ", "No fake or pirated books")}</li>
          <li>
            {x(
              "বর্ণনায় ফোন নম্বর বা ঠিকানা দেবেন না",
              "Do not put phone numbers or addresses in descriptions",
            )}
          </li>
        </ul>
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
        <b>{x("সাহায্য দরকার?", "Need help?")}</b>
        <p className="text-[14px] text-muted">
          {x(
            "যেকোনো বিজ্ঞাপনে সমস্যা দেখলে আমাদের জানান।",
            "Let us know if you spot a problem in any listing.",
          )}
        </p>
        <Btn
          v="secondary"
          icon="Flag"
          onClick={() => setReport(true)}
        >
          {x("রিপোর্ট করুন", "Report")}
        </Btn>
      </div>

      {report && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setReport(false)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full max-w-md">
            <Modal
              title={x("বিজ্ঞাপন রিপোর্ট করুন", "Report listing")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setReport(false)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn v="danger" onClick={() => setReport(false)}>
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
                <label key={r} className="flex gap-2 items-center min-h-9">
                  <span
                    className={`w-5 h-5 rounded-full border ${
                      i === 0 ? "border-accent border-[6px]" : "border-muted"
                    }`}
                  />
                  {r}
                </label>
              ))}
            </Modal>
          </div>
        </div>
      )}

      <div className="flex justify-center">
        <Icon n="ShieldCheck" s={28} c="text-accent" />
      </div>
      </div>
    </div>
  );
}