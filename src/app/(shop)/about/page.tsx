import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "আমাদের সম্পর্কে",
  titleEn: "About",
  description:
    "হাতবদল শিক্ষার্থীদের ফ্রি কমিউনিটি প্ল্যাটফর্ম, যেখানে পুরনো বই হাত থেকে হাতে ন্যায্য দামে কেনা-বেচা হয়, কোনো কমিশন ছাড়া।",
  path: "/about",
});

export default function AboutPage() {
  return (
    <main className="container py-10 grid gap-8">
      <header className="grid gap-3">
        <h1 className="font-serif text-4xl font-bold">আমাদের সম্পর্কে</h1>
        <p className="text-muted leading-relaxed">
          হাতবদল · HatBadal বাংলাদেশভিত্তিক একটি ফ্রি কমিউনিটি প্ল্যাটফর্ম।
          এখানে শিক্ষার্থীরা পুরনো বই সরাসরি একে অপরের কাছে কেনা-বেচা করতে
          পারে, মাঝখানে কোনো মধ্যস্বত্বভোগী বা কমিশন ছাড়া।
        </p>
      </header>

      <section className="grid gap-3 rounded-lg border border-line bg-surface p-6">
        <h2 className="font-serif text-2xl font-bold">কেন হাতবদল</h2>
        <p className="leading-relaxed text-muted">
          প্রতিষ্ঠাতা নিজের পুরনো বই লাইব্রেরিতে ৫০০ টাকায় বিক্রি করে পরে
          দেখেছিলেন একই বই ১৭০০ টাকায় আবার বিক্রি হচ্ছে। মাঝখানের ১২০০
          টাকা পেয়েছিল মধ্যস্বত্বভোগী। অথচ কাছের আরেকজন শিক্ষার্থীরই সেই
          বইটা দরকার ছিল। হাতবদল সেই দুজনকে সরাসরি যুক্ত করে, যাতে বিক্রেতা
          ন্যায্য দাম পায় আর ক্রেতা কম দামে বই পায়।
        </p>
        <p className="leading-relaxed text-muted">
          হাতবদল। হাত থেকে হাতে, ন্যায্য দামে।
        </p>
      </section>

      <section className="grid gap-3 rounded-lg border border-line bg-surface p-6">
        <h2 className="font-serif text-2xl font-bold">কীভাবে কাজ করে</h2>
        <ul className="grid gap-2 leading-relaxed text-muted list-disc pl-5">
          <li>বিক্রেতা বইয়ের ছবি, অবস্থা আর দাম দিয়ে পোস্ট করেন, অ্যাডমিন যাচাই করে প্রকাশ করেন।</li>
          <li>ক্রেতা প্রস্তাব পাঠান, বিক্রেতা একজনকে বেছে নিলে তবেই দুই পক্ষের যোগাযোগের তথ্য দেখা যায়।</li>
          <li>লেনদেন হয় নিরাপদ প্রকাশ্য জায়গায় সামনাসামনি, অগ্রিম টাকা দেওয়ার দরকার নেই।</li>
          <li>পুরনো বইয়ের পাশাপাশি টিউটরসহ শিক্ষার্থীদের অন্য দরকারের মডিউলও ধাপে ধাপে চালু হচ্ছে।</li>
        </ul>
      </section>

      <section className="grid gap-3 rounded-lg border border-line bg-surface p-6">
        <h2 className="font-serif text-2xl font-bold">আমাদের প্রতিশ্রুতি</h2>
        <p className="leading-relaxed text-muted">
          মূল সেবা ফ্রি, কোনো কমিশন নেই। পাবলিক লিস্টিংয়ে নাম, ফোন নম্বর বা
          ঠিকানা দেখানো হয় না। নিরাপত্তা আর সম্মান, দুটোই আমাদের কাছে
          সমান গুরুত্বপূর্ণ।
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/listings" className="font-semibold text-accent hover:underline">বই দেখুন</Link>
          <Link href="/safety" className="font-semibold text-accent hover:underline">নিরাপত্তা নির্দেশনা</Link>
          <Link href="/contact" className="font-semibold text-accent hover:underline">যোগাযোগ</Link>
        </div>
      </section>
    </main>
  );
}
