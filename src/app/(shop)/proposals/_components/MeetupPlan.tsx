"use client";

import { useT2 } from "@/lib/i18n";
import { Banner, Btn, Icon } from "@/components/ui";

export default function MeetupPlan() {
  const x = useT2();
  const rows: [string, string][] = [
    [x("সময়", "Time"), x("কাল বিকাল ৪টা", "Tomorrow 4pm")],
    [x("স্থান", "Place"), x("ক্যাম্পাস লাইব্রেরির সামনে", "In front of the campus library")],
    [x("বিক্রেতা", "Seller"), x("তানজিলা (স্তর ১)", "Tanzila (L1)")],
    [x("ক্রেতা", "Buyer"), x("রাফি", "Rafi")],
  ];
  return (
    <div className="bg-surface2 rounded-lg p-3 grid gap-2">
      <div className="flex items-center gap-2 font-semibold">
        <Icon n="MapPinned" c="text-accent" />
        {x("সাক্ষাতের পরিকল্পনা", "Meetup Plan")}
      </div>
      {rows.map(([l, v]) => (
        <div key={l} className="flex justify-between text-[14px]">
          <span className="text-muted">{l}</span>
          <span className="font-medium">{v}</span>
        </div>
      ))}
      <div className="flex gap-2">
        <Btn size="sm" v="secondary" icon="Share2">
          {x("বন্ধুর সাথে শেয়ার", "Share")}
        </Btn>
        <Btn size="sm" v="secondary" icon="Phone">
          999
        </Btn>
      </div>
      <Banner t="bad">
        {x(
          "অগ্রিম টাকা দেবেন না। বই দেখে, নগদে দিন।",
          "Do not pay in advance. Inspect the book, pay cash.",
        )}
      </Banner>
    </div>
  );
}
