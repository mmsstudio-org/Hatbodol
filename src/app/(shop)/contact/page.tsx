import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/page-seo";

export const metadata: Metadata = pageMetadata({
  titleBn: "যোগাযোগ",
  titleEn: "Contact",
  description:
    "হাতবদলের সঙ্গে যোগাযোগ করুন: সাহায্য, অভিযোগ, পরামর্শ বা ব্যবসায়িক জিজ্ঞাসার জন্য সাপোর্ট পেজ ব্যবহার করুন।",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <main className="container py-10 grid gap-8">
      <header className="grid gap-3">
        <h1 className="font-serif text-4xl font-bold">যোগাযোগ</h1>
        <p className="text-muted leading-relaxed">
          প্রশ্ন, সমস্যা, অভিযোগ বা পরামর্শ, যেকোনো প্রয়োজনে আমাদের সঙ্গে
          যোগাযোগ করুন। সবচেয়ে দ্রুত উত্তর পাবেন সাপোর্ট পেজ থেকে বার্তা
          পাঠালে।
        </p>
      </header>

      <section className="grid gap-3 rounded-lg border border-line bg-surface p-6">
        <h2 className="font-serif text-2xl font-bold">সাহায্য দরকার?</h2>
        <p className="leading-relaxed text-muted">
          অ্যাকাউন্ট, লিস্টিং, প্রস্তাব বা টিউটর সংক্রান্ত যেকোনো সমস্যায়
          সাপোর্ট পেজে বার্তা পাঠান। কোনো লিস্টিং নিয়ে অভিযোগ থাকলে সেই
          লিস্টিংয়ের লিংকসহ জানালে যাচাই সহজ হয়।
        </p>
        <Link href="/support" className="font-semibold text-accent hover:underline w-fit">
          সাপোর্ট পেজে যান
        </Link>
      </section>

      <section className="grid gap-3 rounded-lg border border-line bg-surface p-6">
        <h2 className="font-serif text-2xl font-bold">নিরাপত্তা সংক্রান্ত জরুরি বিষয়</h2>
        <p className="leading-relaxed text-muted">
          কেউ অগ্রিম টাকা চাইলে বা প্রতারণার চেষ্টা করলে টাকা দেবেন না,
          লিস্টিংটি রিপোর্ট করুন। জরুরি বিপদে জাতীয় জরুরি সেবা ৯৯৯-এ কল
          করুন।
        </p>
        <Link href="/safety" className="font-semibold text-accent hover:underline w-fit">
          নিরাপত্তা নির্দেশনা পড়ুন
        </Link>
      </section>

      <section className="grid gap-3 rounded-lg border border-line bg-surface p-6">
        <h2 className="font-serif text-2xl font-bold">অন্যান্য</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/about" className="font-semibold text-accent hover:underline">আমাদের সম্পর্কে</Link>
          <Link href="/blog" className="font-semibold text-accent hover:underline">ব্লগ</Link>
          <Link href="/privacy" className="font-semibold text-accent hover:underline">গোপনীয়তা নীতি</Link>
          <Link href="/terms" className="font-semibold text-accent hover:underline">শর্তাবলি</Link>
        </div>
      </section>
    </main>
  );
}
