// HatBodol — support page info aside and donor list.

"use client";

import { Btn, Empty, SkeletonBlock } from "@/components/ui";
import { InfoCard, SectionHead } from "./support-shared";
import type { useSupport } from "./useSupport";

type Support = ReturnType<typeof useSupport>;

export function SupportAside({ s }: { s: Support }) {
  const { x } = s;
  return (
    <>
{/* Right column on desktop: motivational info, no invented numbers. */}
<aside className="grid gap-4 content-start">
  <InfoCard
    icon="Heart"
    title={x("ছাত্রছাত্রীদের পাশে ছাত্রছাত্রী", "Students beside students")}
    text={x(
      "একজনের পড়া শেষ হওয়া বই আরেকজনের পড়া শুরু হওয়ার বই। হাতবদল সেই হাত বদলের জায়গাটা ধরে রাখে, যাতে ভালো বই ফেলে না থেকে নতুন হাতে পৌঁছে যায়।",
      "One student's finished book is another student's next book. HatBodol keeps that handover going, so good books reach new hands instead of gathering dust.",
    )}
  />
  <InfoCard
    icon="BookOpen"
    title={x("বই হাত বদলায়, খরচ নয়", "Books change hands, not costs")}
    text={x(
      "এখানে বই কেনাবেচায় কোনো কমিশন নেই, কোনো লুকানো চার্জ নেই। প্ল্যাটফর্মটা ফ্রি, আর ফ্রি রাখার জন্যই স্বেচ্ছায় সহায়তা চাওয়া হয়।",
      "There is no commission and no hidden charge on buying or selling books here. The platform is free, and voluntary support is what keeps it free.",
    )}
  />
  <InfoCard
    icon="HandCoins"
    title={x("ছোট সহায়তা, বড় ভরসা", "Small support, real backing")}
    text={x(
      "অনুদান সম্পূর্ণ স্বেচ্ছায়, আর যেকোনো পরিমাণই যথেষ্ট। কেউ বেশি দিলে বাড়তি সুবিধা পায় না, কেউ কম দিলেও কম মর্যাদা পায় না।",
      "Every donation is fully voluntary, and any amount counts. Nobody gets extra benefits for giving more, and nobody is worth less for giving little.",
    )}
  />
  <InfoCard
    icon="ShieldCheck"
    title={x("খোলা তালিকা, পরিষ্কার হিসাব", "An open list, a clear record")}
    text={x(
      "যারা নাম জানিয়েছেন, তাদের নাম এই পাতায় সবার জন্য খোলা থাকে। সহায়তা দেওয়া আর জানানো, দুটোই আপনার ইচ্ছার ওপর।",
      "Everyone who shares their name appears openly on this page. Giving, and letting others know, are both entirely up to you.",
    )}
  />
</aside>
    </>
  );
}

export function DonorsSection({ s }: { s: Support }) {
  const { x, donors, donorsError, refetchDonors, loadingDonors, when } = s;
  return (
    <>
{/* Public donor list: real records only, name and date
    only, amount never public. */}
<section className="bg-surface border border-line rounded-lg overflow-hidden mt-4">
  <SectionHead
    icon="Heart"
    title={x("সাম্প্রতিক সহায়তাকারী", "Recent supporters")}
  />
  <div className="p-4 grid gap-3">
    {donorsError ? (
      <Empty
        icon="TriangleAlert"
        title={x("তালিকা লোড হয়নি", "List did not load")}
        text={x("আবার চেষ্টা করুন।", "Please try again.")}
        action={
          <Btn size="sm" v="secondary" onClick={() => void refetchDonors()}>
            {x("আবার চেষ্টা", "Retry")}
          </Btn>
        }
      />
    ) : loadingDonors && donors.length === 0 ? (
      <div
        className="grid gap-x-8 gap-y-1 md:grid-cols-2 xl:grid-cols-3"
        aria-busy="true"
        aria-label={x("সহায়তাকারীদের তালিকা লোড হচ্ছে", "Loading supporters")}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="flex min-h-11 items-center justify-between gap-3 border-b border-dashed border-line py-2"
            aria-hidden
          >
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="h-3.5 w-20" />
          </div>
        ))}
      </div>
    ) : donors.length === 0 ? (
      <Empty
        icon="Heart"
        title={x("এখনো কেউ সহায়তা জানাননি", "No supporters yet")}
        text={x(
          "প্রথম নামটি আপনার হতে পারে।",
          "The first name here could be yours.",
        )}
      />
    ) : (
      <ul className="grid gap-x-8 gap-y-1 md:grid-cols-2 xl:grid-cols-3">
        {donors.map((d) => (
          <li
            key={d.id}
            className="flex min-h-11 items-center justify-between gap-3 border-b border-dashed border-line py-2"
          >
            <span className="min-w-0 truncate font-medium text-[14px]">
              {d.name ?? x("নাম প্রকাশে অনিচ্ছুক", "Anonymous")}
            </span>
            <span className="shrink-0 text-[12.5px] text-muted tabular-nums">
              {when(d.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    )}
  </div>
</section>
    </>
  );
}
