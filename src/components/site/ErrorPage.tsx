// HatBodol — shared error page, styled like the 404 page.
// One language at a time (BN default), theme-aware through the
// app CSS variables, logo from Site Settings. Buttons: go back
// and back to home. No reload button by design.

"use client";

import Link from "next/link";
import { useState } from "react";
import BrandLogo from "./BrandLogo";
import { Icon } from "@/components/ui";

export default function ErrorPage({
  lang = "bn",
  digest,
  onBack,
  plainLogo = false,
}: {
  lang?: "bn" | "en";
  digest?: string;
  onBack: () => void;
  /** Plain <img> logo for global-error, where the router and
   *  providers may be the thing that broke. */
  plainLogo?: boolean;
}) {
  const bn = lang === "bn";
  const [logoSrc, setLogoSrc] = useState("/api/brand/logo");
  return (
    <div className="container mx-auto p-6 text-center grid gap-3 justify-items-center py-24">
      {plainLogo ? (
        // eslint-disable-next-line @next/next/no-img-element -- brand endpoint, any host/format
        <img
          src={logoSrc}
          alt="HatBodol"
          width={520}
          height={520}
          className="h-14 w-auto object-contain"
          onError={() => {
            if (logoSrc !== "/logo.png") setLogoSrc("/logo.png");
          }}
        />
      ) : (
        <BrandLogo size={56} />
      )}
      <span className="grid h-16 w-16 place-items-center rounded-full bg-bad-s border border-bad-b text-bad">
        <Icon n="TriangleAlert" s={30} />
      </span>
      <div className="font-serif font-bold text-[26px] leading-tight">
        {bn ? "কিছু একটা ভুল হয়েছে" : "Something went wrong"}
      </div>
      <p className="text-muted text-[15px] leading-relaxed w-full sm:w-2/3 lg:w-1/2">
        {bn
          ? "দুঃখিত, এই পাতাটি এখন খোলা যাচ্ছে না। আগের পাতায় ফিরে যান, অথবা হোম থেকে আবার শুরু করুন।"
          : "Sorry, this page could not be opened right now. Go back to the previous page, or start again from home."}
      </p>
      <div className="flex gap-2 flex-wrap justify-center pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-surface text-ink border border-line font-semibold cursor-pointer hover:bg-surface2"
        >
          <Icon n="ArrowLeft" s={17} />
          {bn ? "আগের পাতায় ফিরুন" : "Go back"}
        </button>
        {plainLogo ? (
          // Full navigation on purpose: in global-error the router
          // itself may be broken.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a
            href="/"
            className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
          >
            <Icon n="House" s={17} />
            {bn ? "হোমে ফিরুন" : "Back to home"}
          </a>
        ) : (
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
          >
            <Icon n="House" s={17} />
            {bn ? "হোমে ফিরুন" : "Back to home"}
          </Link>
        )}
      </div>
      {digest && (
        <p className="text-[12px] text-muted pt-2">
          {bn ? "ত্রুটির কোড" : "Error code"}: {digest}
        </p>
      )}
    </div>
  );
}
