// HatBadal — support page (TrxID payment verify flow).
// Two columns on desktop: the payment + verify form on the left,
// motivational info cards on the right. Stacked on mobile. No cost
// meter. The page shows the admin-configured payment methods
// first, then the how-to-pay instructions, then a verify section.
// The donor always enters the TrxID and the amount paid. Strict
// flow: the backend saves a record only after the payment
// verification API confirms success; when verification cannot
// run the form shows a neutral try-again notice, submit stays
// disabled and nothing is saved. One name-sharing toggle
// decides whether the
// account name appears on the public list; sharing a name needs a
// signed-in account, and the saved name is the account name, never
// free text. The donor's email is never public. The public donor
// list below is real data from GET /api/donations: the latest
// 10 donors from the last 30 days, no pagination.
// Nothing here invents statistics or donor names.


"use client";

import { useSupport } from "./useSupport";
import { PaymentSection, VerifySection } from "./SupportPayment";
import { DonorsSection, SupportAside } from "./SupportAside";

export default function SupportClient() {
  const s = useSupport();
  const { x } = s;

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr] lg:items-start">
        <div className="grid gap-4 content-start">
          <div>
            <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
              {x("হাতবদলকে সহায়তা করুন", "Support HatBadal")}
            </h1>
            <p className="text-[14px] text-muted mt-1 leading-relaxed">
              {x(
                "হাতবদল সম্পূর্ণ বিনামূল্যে, কোনো কমিশন নেই। সার্ভার ও ডোমেইনের খরচ মেটাতে চাইলে স্বেচ্ছায় অনুদান দিতে পারেন। অনুদান দিলে কোনো বাড়তি সুবিধা পাওয়া যায় না।",
                "HatBadal is completely free, with no commission. If you like, you can donate voluntarily towards the server and domain costs. A donation buys no extra benefit.",
              )}
            </p>
          </div>

          <PaymentSection s={s} />

          <VerifySection s={s} />

        </div>

        <SupportAside s={s} />
      </div>

        <DonorsSection s={s} />
    </div>
  );
}
