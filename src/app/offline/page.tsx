// HatBodol — offline page. Shown when the device has no connection.
// A service worker is out of scope for Phase 6, so this page is
// reached from links / bookmarks when offline, not by interception.

"use client";

import BrandLogo from "@/components/site/BrandLogo";

export default function OfflinePage() {
  return (
    <div className="container mx-auto p-6 text-center grid gap-3 justify-items-center py-24">
      <BrandLogo size={56} />
      <div className="font-serif font-bold text-[22px]">
        আপনি এখন অফলাইনে আছেন
      </div>
      <p className="text-muted text-[15px] max-w-md">
        ইন্টারনেট সংযোগ নেই বলে এই পাতাটি খোলা যাচ্ছে না। সংযোগ ফিরে
        এলে আবার চেষ্টা করুন।
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold cursor-pointer"
      >
        আবার চেষ্টা করুন
      </button>
    </div>
  );
}
