"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useLang, useSetLang, type Lang } from "@/lib/i18n";
import { Segmented } from "@/components/ui/tabs";

// Shared legal document for the public Privacy Policy and Terms
// pages. One language at a time, following the site language, with
// a BN/EN switch on the page itself. A ?lang=bn or ?lang=en link
// opens that version directly and syncs the site language.
// Layout uses the shared Tailwind container width only.

type Block = string | string[];

interface LegalSection {
  id: string;
  bnHeading: string;
  enHeading: string;
  bn: Block[];
  en: Block[];
}

interface LegalDoc {
  bnTitle: string;
  enTitle: string;
  bnIntro: string;
  enIntro: string;
  bnSummary: string[];
  enSummary: string[];
  sections: LegalSection[];
}

const EFFECTIVE_BN = "কার্যকর: ১৩ ডিসেম্বর ২০২৬";
const EFFECTIVE_EN = "Effective: 13 December 2026";

const PRIVACY: LegalDoc = {
  bnTitle: "গোপনীয়তা নীতি",
  enTitle: "Privacy Policy",
  bnIntro:
    "হাতবদল (HatBodol) ময়মনসিংহের ছাত্রছাত্রীদের জন্য একটি স্থানীয় পিয়ার-টু-পিয়ার বই ও জিনিসপত্র কেনাবেচার বোর্ড। এই নীতিতে আমরা কী তথ্য সংগ্রহ করি, কেন করি, কার সঙ্গে শেয়ার করি, কতদিন রাখি এবং আপনি কীভাবে আপনার তথ্য নিয়ন্ত্রণ করতে পারেন, তা পরিষ্কার করে বলা হয়েছে। এই পেজটি লগইন ছাড়াই সবার জন্য খোলা।",
  enIntro:
    "HatBodol (হাতবদল) is a local peer-to-peer board where students in Mymensingh list used books and other items and arrange deals directly with each other. This policy explains what information we collect, why we collect it, who we share it with, how long we keep it, and how you can control it. This page is public and does not require sign-in.",
  bnSummary: [
    "লগইন শুধু Google দিয়ে। আমরা আপনার Google নাম, ইমেইল ও প্রোফাইল ছবি পাই, পাসওয়ার্ড কখনো দেখি না।",
    "ফোন নম্বর সার্বজনীন বিজ্ঞাপনে দেখানো হয় না। প্রস্তাব গৃহীত বা রিজার্ভ হলেই কেবল লেনদেনের অপর পক্ষ যোগাযোগের তথ্য দেখতে পারেন।",
    "আমরা ব্যক্তিগত তথ্য বিক্রি করি না এবং বিজ্ঞাপনের জন্য ব্যক্তিগতকরণ চালু করি না।",
    "আপনি প্রোফাইল সেটিংস থেকে নিজের তথ্য হালনাগাদ করতে এবং অ্যাকাউন্ট মুছে ফেলতে পারেন।",
  ],
  enSummary: [
    "Sign-in is with Google only. We receive your Google name, email address and profile photo, and we never see your password.",
    "Phone numbers never appear on public listings. Contact details are shown to the other party only after a proposal is accepted or reserved.",
    "We do not sell personal information and we do not enable ad personalization.",
    "You can update your information and delete your account from your profile settings.",
  ],
  sections: [
    {
      id: "who-we-are",
      bnHeading: "আমরা কারা এবং এই নীতি কোথায় প্রযোজ্য",
      enHeading: "Who we are and where this policy applies",
      bn: [
        "হাতবদল শুধু ক্রেতা ও বিক্রেতাকে যোগাযোগ করিয়ে দেয়। ছাত্রছাত্রীরা নিজের পুরনো বই বা অন্য জিনিসের বিজ্ঞাপন দেন, ক্রেতারা প্রস্তাব পাঠান, এবং লেনদেন হয় সামনাসামনি দেখা করে। হাতবদল নিজে বই বা জিনিস কেনে না, বেচে না, মালিকও নয়, এবং কোনো লেনদেনের পক্ষও নয়।",
        "এই নীতি হাতবদল ওয়েবসাইট ও এর ভেতরের সেবাগুলোর ক্ষেত্রে প্রযোজ্য। আপনি যখন কোনো বাইরের সেবায় যান, যেমন Google, YouTube, Telegram বা Google Drive, তখন সেই সেবার নিজস্ব গোপনীয়তা নীতি প্রযোজ্য হয়।",
      ],
      en: [
        "HatBodol only connects buyers and sellers. Students list their own used books or other items, buyers send proposals, and the deal itself happens face to face. HatBodol does not buy or sell items, does not own them, and is not a party to any deal.",
        "This policy applies to the HatBodol website and the services inside it. When you move to an outside service, such as Google, YouTube, Telegram or Google Drive, that service's own privacy policy applies.",
      ],
    },
    {
      id: "google-sign-in",
      bnHeading: "Google দিয়ে লগইনের তথ্য",
      enHeading: "Information from Google sign-in",
      bn: [
        "লগইন শুধু Google অ্যাকাউন্ট দিয়ে হয়। আপনি Google দিয়ে লগইন করলে আমরা আপনার নাম, ইমেইল ঠিকানা ও প্রোফাইল ছবি পাই এবং আপনার অ্যাকাউন্ট ও সেশন চালানোর জন্য প্রয়োজনীয় শনাক্তকারী তথ্য সংরক্ষণ করি।",
        [
          "আমরা আপনার Google পাসওয়ার্ড কখনো দেখি না এবং কোনো পাসওয়ার্ড সংরক্ষণ করি না।",
          "আমরা আপনার Gmail, Google Drive ফাইল বা Google অ্যাকাউন্টের অন্য কোনো ব্যক্তিগত তথ্যে প্রবেশাধিকার চাই না।",
          "আপনি নিজে কোনো বিজ্ঞাপনে Google Drive ছবির লিংক দিলে ছবিটি Drive থেকেই দেখানো হয়। সেটি আপনার দেওয়া লিংক, আপনার Drive অ্যাকাউন্টে আমাদের প্রবেশাধিকার নয়।",
        ],
      ],
      en: [
        "Sign-in is with a Google account only. When you sign in with Google, we receive your name, email address and profile photo, and we store the identifiers needed to run your account and session.",
        [
          "We never see your Google password and we do not store any password for you.",
          "We do not ask for access to your Gmail, your Google Drive files, or any other personal data in your Google account.",
          "If you add a Google Drive photo link to a listing yourself, the photo is shown from Drive. That is a link you provided, not access by us to your Drive account.",
        ],
      ],
    },
    {
      id: "information-you-provide",
      bnHeading: "আপনি যে তথ্য দেন",
      enHeading: "Information you provide",
      bn: [
        "সেবা ব্যবহারের সময় আপনি যা দেন, তা আমরা সংরক্ষণ করি। এর মধ্যে থাকতে পারে:",
        [
          "প্রোফাইলের তথ্য: আপনার এলাকা, ভাষা ও থিম পছন্দ, বিজ্ঞপ্তির পছন্দ এবং ফোন নম্বর, যদি আপনি যোগ করেন।",
          "বিজ্ঞাপনের তথ্য: মডিউল ও ক্যাটাগরি, শিরোনাম, লেখক বা জিনিসের বিবরণ, দাম, অবস্থা, এলাকা, বিবরণ, আপলোড করা ছবি, Google Drive ছবির লিংক এবং YouTube ভিডিও লিংক, যদি আপনি দেন। মেস সিটের মতো কিছু মডিউলে বাড়তি ক্ষেত্র থাকতে পারে, যেমন সিটের ক্ষেত্রে লিঙ্গের তথ্য।",
          "প্রস্তাবের তথ্য: প্রস্তাবিত দাম, দেখা করার জায়গা, পছন্দের সময়, বার্তা এবং যোগাযোগের তথ্য, যদি আপনি প্রস্তাবে দেন।",
          "রিপোর্টের তথ্য: রিপোর্টের কারণ ও বিবরণ, এবং কোন বিজ্ঞাপন বা ব্যবহারকারী সম্পর্কে রিপোর্ট করা হয়েছে।",
          "আপনার কার্যকলাপ: পছন্দের তালিকা, ব্লক, অপেক্ষার তালিকা, বিজ্ঞপ্তি এবং লেনদেনের অগ্রগতির রেকর্ড।",
          "অনুদানের তথ্য: আপনি স্বেচ্ছায় অনুদান দিলে ট্রানজেকশন আইডি (TrxID), পাঠানো টাকার পরিমাণ এবং নাম প্রকাশে আপনার সম্মতি আছে কিনা।",
        ],
      ],
      en: [
        "We store what you provide while using the service. This can include:",
        [
          "Profile information: your area, language and theme preferences, notification preferences, and your phone number if you add one.",
          "Listing information: module and category, title, author or item details, price, condition, area, description, uploaded photos, Google Drive photo links and a YouTube video link if you add one. Some modules have extra fields, such as gender details for mess seats.",
          "Proposal information: the offered price, meetup point, preferred time, message, and contact details if you include them in the proposal.",
          "Report information: the report reason and details, and which listing or user was reported.",
          "Your activity: favourites, blocks, waitlists, notifications and records of how a deal progressed.",
          "Donation information: if you donate voluntarily, the transaction ID (TrxID), the amount sent, and whether you agreed to share your name.",
        ],
      ],
    },
    {
      id: "phone-verification",
      bnHeading: "ফোন নম্বর ও যাচাই",
      enHeading: "Phone number and verification",
      bn: [
        "ফোন নম্বর যোগ করা আপনার ইচ্ছার ওপর নির্ভর করে, তবে প্রশাসকের সেটিংস অনুযায়ী কোনো কোনো ক্ষেত্রে যাচাই করা ফোন নম্বর প্রয়োজন হতে পারে। একটি ফোন নম্বর শুধু একটি অ্যাকাউন্টের সঙ্গে যুক্ত থাকতে পারে।",
        "যাচাই চালু থাকলে এবং SMS সেবা কনফিগার করা থাকলে, আমরা SMS গেটওয়ের মাধ্যমে একবার ব্যবহারযোগ্য কোড (OTP) পাঠাতে পারি। SMS সেবা না থাকলে প্রশাসক হাতে যাচাই করে নম্বরটি যাচাই করা হিসেবে চিহ্নিত করতে পারেন। অন্যের নম্বর ব্যবহারের অভিযোগ এলে রিপোর্টের ভিত্তিতে প্রশাসক নম্বরটি অ্যাকাউন্ট থেকে খুলে দিতে পারেন।",
      ],
      en: [
        "Adding a phone number is your choice, although site settings may require a verified phone number for some actions. One phone number can be linked to one account only.",
        "When verification is enabled and an SMS service is configured, we may send a one-time code (OTP) through an SMS gateway. When no SMS service is available, an admin may verify the number manually and mark it as verified. If misuse of someone else's number is reported, an admin can unbind that number from the account.",
      ],
    },
    {
      id: "automatic-information",
      bnHeading: "স্বয়ংক্রিয়ভাবে সংগৃহীত তথ্য",
      enHeading: "Information collected automatically",
      bn: [
        "নিরাপত্তা, সমস্যা খুঁজে বের করা এবং সেবা বোঝার জন্য কিছু তথ্য স্বয়ংক্রিয়ভাবে তৈরি হয়:",
        [
          "সার্ভার ও নিরাপত্তা লগ: কোন পেজ বা কাজ কখন হয়েছে, তার সাধারণ রেকর্ড এবং প্রশাসনিক কাজের অডিট লগ।",
          "পুশ বিজ্ঞপ্তি: আপনি অনুমতি দিলে Firebase Cloud Messaging পুশ টোকেন, তার সঙ্গে ব্রাউজার বা ডিভাইসের সাধারণ তথ্য (user agent ও platform) এবং শেষ কখন দেখা গেছে, সেই সময়।",
          "Firebase Analytics, চালু থাকলে: পেজ ও মডিউল দেখা, পোস্ট, প্রস্তাব, বিক্রি এবং যাচাই হওয়া অনুদানের পরিমাণের মতো ঘটনা, ডিভাইস ও ব্রাউজারের সাধারণ তথ্য এবং আনুমানিক এলাকা। আপনার নাম, ইমেইল, ফোন নম্বর, ঠিকানা বা TrxID Analytics-এ পাঠানো হয় না।",
          "Firebase Performance Monitoring, চালু থাকলে: পেজ লোড ও নেটওয়ার্কের সময় এবং পোস্ট বা প্রস্তাবের মতো কাজের পারফরম্যান্স ট্রেস।",
          "Firebase Remote Config: রক্ষণাবেক্ষণ মোডের মতো সাইট কনফিগারেশন পড়ার জন্য Firebase প্রয়োজনীয় অ্যাপ বা ডিভাইস শনাক্তকারী প্রক্রিয়া করতে পারে।",
        ],
      ],
      en: [
        "Some information is created automatically for security, troubleshooting and understanding the service:",
        [
          "Server and security logs: basic records of which pages or actions happened and when, plus audit logs of admin actions.",
          "Push notifications: if you allow them, a Firebase Cloud Messaging push token together with general browser or device information (user agent and platform) and when it was last seen.",
          "Firebase Analytics, when enabled: events such as page and module views, posts, proposals, sales and verified donation amounts, together with general device and browser information and approximate location. Your name, email, phone number, address and TrxID are never sent to Analytics.",
          "Firebase Performance Monitoring, when enabled: page load and network timings and performance traces for actions such as posting and sending a proposal.",
          "Firebase Remote Config: Firebase may process the app or device identifiers needed to read site configuration such as maintenance mode.",
        ],
      ],
    },
    {
      id: "how-we-use",
      bnHeading: "তথ্য কীভাবে ব্যবহার করি",
      enHeading: "How we use information",
      bn: [
        "আপনার তথ্য শুধু হাতবদল চালানো, নিরাপদ রাখা ও উন্নত করার কাজে ব্যবহার হয়:",
        [
          "বিজ্ঞাপন দেখানো, প্রস্তাব পৌঁছে দেওয়া এবং লেনদেনের অগ্রগতি জানানো।",
          "বিজ্ঞাপন পর্যালোচনা, রিপোর্ট যাচাই, প্রতারণা ও নিয়ম ভঙ্গের বিরুদ্ধে ব্যবস্থা নেওয়া।",
          "সাইটে ও পুশের মাধ্যমে বিজ্ঞপ্তি পাঠানো, আপনার বিজ্ঞপ্তির পছন্দ অনুযায়ী।",
          "স্বেচ্ছামূলক অনুদান যাচাই করা এবং হিসাব রাখা।",
          "সাইট কতটা ব্যবহৃত হচ্ছে ও কোথায় ধীরগতি আছে, তা বুঝে সেবা উন্নত করা।",
          "আইনগত বাধ্যবাধকতা পূরণ করা এবং অধিকার ও নিরাপত্তা রক্ষা করা।",
        ],
        "বিজ্ঞাপনের জন্য আপনার তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি করা হয় না এবং বিজ্ঞাপন ব্যক্তিগতকরণ চালু করা হয় না।",
      ],
      en: [
        "Your information is used only to run, protect and improve HatBodol:",
        [
          "Showing listings, delivering proposals and updating you on a deal.",
          "Reviewing listings, checking reports, and acting against fraud and rule breaking.",
          "Sending in-site and push notifications according to your notification preferences.",
          "Verifying voluntary donations and keeping donation records.",
          "Understanding how the site is used and where it is slow, so we can improve it.",
          "Meeting legal obligations and protecting rights and safety.",
        ],
        "Your data is never sold to third parties for advertising, and ad personalization is not enabled.",
      ],
    },
    {
      id: "public-and-contact-sharing",
      bnHeading: "কোন তথ্য সার্বজনীন, আর যোগাযোগ কখন শেয়ার হয়",
      enHeading: "What is public and when contact details are shared",
      bn: [
        "প্রকাশিত বিজ্ঞাপনের শিরোনাম, বিবরণ, দাম, ছবি, এলাকা ও ভিডিও লিংক সার্বজনীনভাবে দেখা যায়। বিক্রেতার নাম ও প্রোফাইল ছবি বিজ্ঞাপনের সঙ্গে দেখা যেতে পারে। বিজ্ঞাপনের বিবরণে ফোন নম্বর, ঠিকানা বা সামাজিক যোগাযোগের আইডি দেওয়া নিষিদ্ধ।",
        "আপনার ইমেইল ও ফোন নম্বর সার্বজনীন বিজ্ঞাপনে দেখানো হয় না। যোগাযোগের তথ্য শেয়ার হয় শুধু প্রস্তাব গৃহীত বা রিজার্ভ হওয়ার পর, লেনদেনের অপর পক্ষের সঙ্গে। বিক্রেতা গ্রহণের সময় ফোন নম্বর শেয়ার করার অপশন বন্ধ রাখলে ক্রেতা বিক্রেতার নম্বর দেখতে পাবেন না। ক্রেতার দেওয়া যোগাযোগের তথ্য বা অ্যাকাউন্টের ফোন নম্বর বিক্রেতা দেখতে পান প্রস্তাব গৃহীত বা রিজার্ভ হওয়ার পরেই। রিপোর্ট প্রকাশ করা হয় না, তা শুধু প্রশাসকরা দেখেন।",
      ],
      en: [
        "A published listing's title, description, price, photos, area and video link are visible publicly. The seller's name and profile photo may appear with the listing. Phone numbers, addresses and social media IDs are not allowed in listing descriptions.",
        "Your email address and phone number never appear on public listings. Contact details are shared only after a proposal is accepted or reserved, and only with the other party to that deal. If the seller turns contact sharing off while accepting, the buyer does not see the seller's number. The seller sees the buyer's proposal contact or account phone number only after acceptance or reservation. Reports are not published; only admins see them.",
      ],
    },
    {
      id: "service-providers",
      bnHeading: "সেবাদাতা ও তথ্য প্রক্রিয়াকারী",
      enHeading: "Service providers and processors",
      bn: [
        "আমরা আপনার ব্যক্তিগত তথ্য বিক্রি বা ভাড়া দিই না। সেবা চালাতে নিচের ধরনের সেবাদাতারা শুধু প্রয়োজনীয় তথ্য প্রক্রিয়া করতে পারেন:",
        [
          "Google: লগইন, Firebase Analytics, Firebase Performance Monitoring, Firebase Remote Config এবং Firebase Cloud Messaging পুশ বিজ্ঞপ্তি। YouTube ভিডিও এম্বেড ও Google Drive ছবির লিংক দেখানোর ক্ষেত্রেও Google জড়িত থাকে।",
          "হোস্টিং ও ডাটাবেস সেবাদাতা: ওয়েবসাইট, অ্যাকাউন্ট, বিজ্ঞাপন, প্রস্তাব ও অন্যান্য রেকর্ড সংরক্ষণের জন্য।",
          "স্টোরেজ সেবাদাতা: আপলোড করা ছবি ও ফাইল প্রশাসকের কনফিগার করা S3-সামঞ্জস্যপূর্ণ স্টোরেজে রাখা হয়।",
          "Telegram: নতুন বিজ্ঞাপন প্রশাসকের পর্যালোচনার জন্য একটি প্রশাসনিক Telegram চ্যাটে পাঠানো হতে পারে, যেখানে বিজ্ঞাপনের বিবরণ ও বিক্রেতার নাম থাকতে পারে। প্রশাসক চালু করলে অনুমোদিত বিজ্ঞাপন একটি সার্বজনীন Telegram চ্যানেলেও যেতে পারে, সেখানে শুধু সার্বজনীন তথ্য থাকে, বিক্রেতার ফোন নম্বর বা সঠিক ঠিকানা থাকে না।",
          "SMS গেটওয়ে, কনফিগার করা থাকলে: ফোন যাচাইয়ের OTP পাঠানোর জন্য আপনার ফোন নম্বর ও কোড।",
          "পেমেন্ট যাচাই সেবা, চালু থাকলে: অনুদান যাচাইয়ের জন্য সার্ভার থেকে TrxID ও টাকার পরিমাণ পাঠানো হয়। আপনি নাম প্রকাশে সম্মতি দিলে নামের নোটও যেতে পারে। অনুদানের পরিমাণ শুধু প্রশাসক দেখতে পান, সার্বজনীন দাতা তালিকায় তা দেখানো হয় না।",
        ],
        "আইনগত বাধ্যবাধকতা থাকলে সংশ্লিষ্ট কর্তৃপক্ষের সঙ্গে প্রয়োজনীয় তথ্য শেয়ার করা হতে পারে।",
      ],
      en: [
        "We do not sell or rent your personal information. The following kinds of service providers may process only the information needed to run the service:",
        [
          "Google: sign-in, Firebase Analytics, Firebase Performance Monitoring, Firebase Remote Config and Firebase Cloud Messaging push notifications. Google is also involved when a YouTube video is embedded or a Google Drive photo link is shown.",
          "Hosting and database providers: to store the website, accounts, listings, proposals and other records.",
          "Storage providers: uploaded photos and files are kept in S3-compatible storage configured by the admin.",
          "Telegram: a new listing may be sent to an admin Telegram chat for review, including the listing details and the seller's name. If the admin enables it, an approved listing may also be posted to a public Telegram channel with public information only, never the seller's phone number or exact address.",
          "An SMS gateway, when configured: your phone number and code, to send phone verification OTP messages.",
          "A payment verification service, when enabled: the TrxID and amount are sent from our server to verify a donation. If you agreed to share your name, a name note may be sent as well. The donation amount is visible to admins only and never appears on the public donor list.",
        ],
        "Where the law requires it, necessary information may be shared with the relevant authority.",
      ],
    },
    {
      id: "cookies-and-local-storage",
      bnHeading: "কুকি, লোকাল স্টোরেজ ও সেশন",
      enHeading: "Cookies, local storage and sessions",
      bn: [
        "লগইন অবস্থা ধরে রাখতে সেশন কুকি ব্যবহার হয়। Analytics চালু থাকলে Google-এর _ga ধরনের কুকি থাকতে পারে। আপনার ব্রাউজারের লোকাল স্টোরেজে ভাষা ও থিম পছন্দ, লগইন শুরুর সাময়িক চিহ্ন, এবং পুশ বিজ্ঞপ্তির টোকেন ও তার সংক্রান্ত সময়ের তথ্য থাকতে পারে।",
        "এগুলো সাইট চালানো, আপনার পছন্দ মনে রাখা ও ব্যবহার বোঝার জন্য। আপনি ব্রাউজার থেকে কুকি ও লোকাল স্টোরেজ মুছে ফেলতে বা ব্লক করতে পারেন, তবে তাতে লগইন, পছন্দ বা পুশ বিজ্ঞপ্তি ঠিকমতো কাজ নাও করতে পারে।",
      ],
      en: [
        "A session cookie keeps you signed in. When Analytics is enabled, Google cookies such as _ga may be set. Your browser's local storage may hold your language and theme preferences, a temporary sign-in marker, and your push notification token with related timestamps.",
        "These are used to run the site, remember your preferences and understand usage. You can clear or block cookies and local storage in your browser, but sign-in, preferences or push notifications may then not work properly.",
      ],
    },
    {
      id: "retention-and-deletion",
      bnHeading: "তথ্য কতদিন থাকে ও পরিষ্কার করা",
      enHeading: "Retention, cleanup and deletion",
      bn: [
        "আপনার অ্যাকাউন্ট সক্রিয় থাকা পর্যন্ত আপনার তথ্য থাকে। কিছু তথ্য নিয়মিত পরিষ্কার করা হয়:",
        [
          "নির্ধারিত সময় ধরে দেখা না যাওয়া পুশ টোকেন মুছে ফেলা হয়। বর্তমান ডিফল্ট হলো ৯০ দিন, প্রশাসক এই সময় বদলাতে পারেন।",
          "বিক্রি হয়ে যাওয়া বা বিক্রি হয়েছে বলে ধরা বিজ্ঞাপনের আপলোড করা ছবি নির্ধারিত সময় পর স্টোরেজ থেকে মুছে ফেলা হয়। বর্তমান ডিফল্ট হলো ৩০ দিন, প্রশাসক এই সময় বদলাতে পারেন। বিজ্ঞাপনের রেকর্ড ও ইতিহাস থাকতে পারে। Google Drive ছবির ক্ষেত্রে শুধু আমাদের রেকর্ডটি সরে, আপনার Drive ফাইল আমরা মুছি না।",
          "আপনি প্রোফাইল সেটিংস থেকে অ্যাকাউন্ট মুছে ফেলতে পারেন। তাতে আপনার প্রোফাইল, বিজ্ঞাপন, প্রস্তাব, রিপোর্ট, বিজ্ঞপ্তি, পুশ টোকেন, সেশন ও ফোন যাচাইয়ের রেকর্ড মুছে যায়। অনুদানের রেকর্ড, অডিট লগ ও সাইট সেটিংসের রেকর্ডে আপনার ব্যবহারকারী রেফারেন্স সরিয়ে রেকর্ডটি নিরাপত্তা, হিসাব ও আইনগত কারণে রাখা হতে পারে।",
        ],
      ],
      en: [
        "Your information stays while your account is active. Some data is cleaned up regularly:",
        [
          "Push tokens that have not been seen for the configured period are deleted. The current default is 90 days, and the admin can change this period.",
          "Uploaded images of sold or assumed-sold listings are deleted from storage after the configured period. The current default is 30 days, and the admin can change this period. The listing record and history may remain. For Google Drive photos only our record is removed; we do not delete your Drive file.",
          "You can delete your account from your profile settings. That removes your profile, listings, proposals, reports, notifications, push tokens, sessions and phone verification records. Donation records, audit logs and site settings records may be kept with your user reference removed, for safety, accounting and legal reasons.",
        ],
      ],
    },
    {
      id: "your-rights",
      bnHeading: "আপনার অধিকার ও পছন্দ",
      enHeading: "Your rights and choices",
      bn: [
        "আপনি যেকোনো সময়:",
        [
          "নিজের প্রোফাইল, বিজ্ঞাপন, প্রস্তাব ও বিজ্ঞপ্তি দেখতে পারেন।",
          "এলাকা, ফোন নম্বর, ভাষা, থিম ও বিজ্ঞপ্তির পছন্দ হালনাগাদ করতে পারেন। Google নাম, ইমেইল বা ছবি বদলাতে হলে তা আপনার Google অ্যাকাউন্ট থেকে বদলাতে হবে।",
          "নিজের বিজ্ঞাপন সম্পাদনা বা মুছে ফেলতে পারেন এবং পুশ বিজ্ঞপ্তির অনুমতি বন্ধ করতে পারেন।",
          "প্রোফাইল সেটিংস থেকে অ্যাকাউন্ট মুছে ফেলতে পারেন।",
          "আপনার তথ্য সম্পর্কে জানতে, সংশোধন বা মোছার অনুরোধ করতে, অথবা কোনো ব্যবহার নিয়ে আপত্তি জানাতে সহায়তা পেজের মাধ্যমে যোগাযোগ করতে পারেন। আমরা অনুরোধ যাচাই করে যথাসম্ভব উত্তর দেব।",
        ],
      ],
      en: [
        "At any time, you can:",
        [
          "View your own profile, listings, proposals and notifications.",
          "Update your area, phone number, language, theme and notification preferences. To change your Google name, email or photo, change it in your Google account.",
          "Edit or delete your own listings and turn off push notification permission.",
          "Delete your account from your profile settings.",
          "Contact us through the Support page to ask about your information, request a correction or deletion, or object to a use of it. We will verify the request and respond as far as we reasonably can.",
        ],
      ],
    },
    {
      id: "security",
      bnHeading: "নিরাপত্তা ব্যবস্থা",
      enHeading: "Security",
      bn: [
        "লগইন শুধু Google দিয়ে হয় বলে আমরা কোনো পাসওয়ার্ড সংরক্ষণ করি না। সাইট সেটিংসের গোপন চাবি এনক্রিপ্ট করে রাখা হয়, প্রশাসনিক প্রবেশাধিকার ভূমিকা অনুযায়ী সীমিত থাকে, এবং প্রশাসকদের জন্য বাড়তি যাচাই ব্যবস্থা থাকে।",
        "তবু কোনো অনলাইন সেবাই সম্পূর্ণ নিরাপদ নয়। নিজের Google অ্যাকাউন্ট সুরক্ষিত রাখুন, যোগাযোগের তথ্য শুধু প্রয়োজনীয় ক্ষেত্রে শেয়ার করুন, এবং সন্দেহজনক কিছু দেখলে রিপোর্ট করুন।",
      ],
      en: [
        "Because sign-in is Google-only, we store no passwords. Secret site settings keys are stored encrypted, admin access is limited by role, and admins have additional verification controls.",
        "No online service is completely safe. Keep your Google account secure, share contact details only where needed, and report anything suspicious.",
      ],
    },
    {
      id: "children",
      bnHeading: "শিশু ও কম বয়সী ব্যবহারকারী",
      enHeading: "Children and younger users",
      bn: [
        "হাতবদলে বয়স যাচাই বা পরিচয়পত্র যাচাই করা হয় না, তাই কলেজের ছাত্রছাত্রীরাও বই কিনতে বা বেচতে পারেন। Google অ্যাকাউন্ট ব্যবহারের ক্ষেত্রে Google-এর নিজস্ব বয়স ও শর্ত প্রযোজ্য।",
        "১৮ বছরের কম বয়সী ব্যবহারকারীদের লেনদেনের আগে অভিভাবককে জানানো উচিত এবং সবসময় জনসমাগমের জায়গায়, দিনের বেলায় দেখা করা উচিত। কোনো অভিভাবক মনে করলে যে তার সন্তানের তথ্য এখানে আছে এবং তা সরানো দরকার, তিনি সহায়তা পেজের মাধ্যমে যোগাযোগ করতে পারেন, আমরা যাচাই করে ব্যবস্থা নেব।",
      ],
      en: [
        "HatBodol does not verify age or identity documents, so college students can buy and sell books here. Google's own age rules and terms apply to the use of a Google account.",
        "Users under 18 should tell a guardian before a deal and always meet in a public place during the day. If a guardian believes their child's information is here and should be removed, they can contact us through the Support page and we will check and act.",
      ],
    },
    {
      id: "changes",
      bnHeading: "নীতির পরিবর্তন",
      enHeading: "Changes to this policy",
      bn: [
        "এই নীতি সময় সময় হালনাগাদ হতে পারে, যেমন নতুন সুবিধা বা নতুন সেবাদাতা যোগ হলে। গুরুত্বপূর্ণ পরিবর্তন হলে সাইটে জানানো হবে এবং এই পেজে কার্যকর তারিখ বদলে দেওয়া হবে। পরিবর্তনের পর সাইট ব্যবহার চালিয়ে গেলে নতুন নীতি প্রযোজ্য হবে।",
      ],
      en: [
        "This policy may be updated from time to time, for example when a new feature or a new service provider is added. Significant changes will be announced on the site and the effective date on this page will be updated. Continued use of the site after a change means the new policy applies.",
      ],
    },
    {
      id: "contact",
      bnHeading: "যোগাযোগ",
      enHeading: "Contact",
      bn: [
        "গোপনীয়তা নিয়ে প্রশ্ন, সংশোধন বা মোছার অনুরোধ, অথবা কোনো অভিযোগ থাকলে সহায়তা পেজের মাধ্যমে জানান। এই পেজে বা সাইটের ফুটারে যোগাযোগের ইমেইল দেখানো থাকলে সেই ইমেইলেও লিখতে পারেন। সাইটের ভেতরে রিপোর্ট করলে তা শুধু প্রশাসকরা দেখেন।",
      ],
      en: [
        "For privacy questions, correction or deletion requests, or complaints, contact us through the Support page. If a contact email is shown on this page or in the site footer, you may also write to that email. Reports made inside the site are seen by admins only.",
      ],
    },
  ],
};

const TERMS: LegalDoc = {
  bnTitle: "শর্তাবলি",
  enTitle: "Terms & Conditions",
  bnIntro:
    "হাতবদল (HatBodol) ব্যবহার করলে আপনি নিচের শর্তাবলি মেনে নিচ্ছেন। এটি ময়মনসিংহের ছাত্রছাত্রীদের জন্য একটি বিনামূল্যের স্থানীয় বোর্ড। লেনদেন হয় সামনাসামনি দেখা করে, কোনো অগ্রিম পেমেন্ট নেই। অনুগ্রহ করে মনোযোগ দিয়ে পড়ুন। এই পেজটি লগইন ছাড়াই সবার জন্য খোলা।",
  enIntro:
    "By using HatBodol (হাতবদল) you accept the terms below. It is a free local board for the students of Mymensingh. Deals happen face to face, with no advance payment. Please read carefully. This page is public and does not require sign-in.",
  bnSummary: [
    "হাতবদল শুধু ক্রেতা ও বিক্রেতাকে যোগাযোগ করিয়ে দেয়, লেনদেনের পক্ষ নয়।",
    "সেবাটি বিনামূল্যে। কোনো কমিশন বা লিস্টিং ফি নেই।",
    "কোনো অগ্রিম পেমেন্ট নয়। জিনিস হাতে দেখে, যাচাই করে, সামনাসামনি লেনদেন করুন।",
    "সত্য তথ্য দিয়ে শুধু নিজের জিনিসের বিজ্ঞাপন দিন। প্রতারণা ও নিষিদ্ধ জিনিস সম্পূর্ণ নিষিদ্ধ।",
  ],
  enSummary: [
    "HatBodol only connects buyers and sellers and is not a party to any deal.",
    "The service is free. There is no commission and no listing fee.",
    "Never pay in advance. Inspect the item in person and complete the deal face to face.",
    "List only your own items with truthful information. Fraud and prohibited items are strictly banned.",
  ],
  sections: [
    {
      id: "acceptance",
      bnHeading: "শর্ত মেনে নেওয়া ও সেবার পরিধি",
      enHeading: "Acceptance and scope of the service",
      bn: [
        "হাতবদল ওয়েবসাইট ঘুরে দেখা লগইন ছাড়াই করা যায়। বিজ্ঞাপন দেওয়া, প্রস্তাব পাঠানো বা অন্যান্য সদস্য সুবিধা ব্যবহার করতে Google দিয়ে লগইন করতে হয়। সাইট ব্যবহার করলেই এই শর্তাবলি এবং গোপনীয়তা নীতি আপনার ক্ষেত্রে প্রযোজ্য হয়। কোনো শর্তে রাজি না হলে সেবাটি ব্যবহার করবেন না।",
        "বই ছাড়াও মেস সিট, গৃহস্থালি জিনিস, বান্ডল, বিনামূল্যে দেওয়া বা অদলবদলের মতো মডিউল থাকতে পারে। প্রতিটি মডিউলের বাড়তি নিয়ম সাইটে দেখানো থাকলে তা-ও মেনে চলতে হবে।",
      ],
      en: [
        "You can browse the HatBodol website without signing in. Posting a listing, sending a proposal and using other member features require sign-in with Google. By using the site, these terms and the Privacy Policy apply to you. If you do not agree with any term, do not use the service.",
        "Besides books, there may be modules such as mess seats, household items, bundles, giveaways and swaps. Any extra rules shown on the site for a module must also be followed.",
      ],
    },
    {
      id: "connector-only",
      bnHeading: "হাতবদল শুধু সংযোগকারী",
      enHeading: "HatBodol is a connector only",
      bn: [
        "হাতবদল শুধু ক্রেতা ও বিক্রেতাকে যোগাযোগ করিয়ে দেয়। আমরা কোনো বই বা জিনিসের মালিক নই, বিক্রেতা নই, ক্রেতা নই, কারো প্রতিনিধিও নই। জিনিসের মান, দাম, মালিকানা, বিবরণের সত্যতা বা লেনদেনের ফলাফলের নিশ্চয়তা আমরা দিই না।",
        "লেনদেন করবেন কিনা, সেই সিদ্ধান্ত ও তার দায় সম্পূর্ণ আপনার। জিনিস হাতে দেখে, যাচাই করে, তারপর টাকা দিন।",
      ],
      en: [
        "HatBodol only connects buyers and sellers. We do not own any book or item, we are not the seller or the buyer, and we do not act as anyone's agent. We do not guarantee the quality, price, ownership, truth of a description, or the outcome of any deal.",
        "Whether to complete a deal is entirely your decision and your responsibility. Inspect the item in person, check it, and only then pay.",
      ],
    },
    {
      id: "accounts",
      bnHeading: "অ্যাকাউন্ট",
      enHeading: "Accounts",
      bn: [
        "লগইন শুধু Google অ্যাকাউন্ট দিয়ে। এক ব্যক্তির একটি অ্যাকাউন্ট থাকা উচিত। আপনার অ্যাকাউন্ট দিয়ে যা করা হয়, তার দায় আপনার, তাই নিজের Google লগইন অন্য কারো সঙ্গে শেয়ার করবেন না এবং অন্যের অ্যাকাউন্ট ব্যবহার করবেন না।",
        "আপনি চাইলে ফোন নম্বর যোগ করতে পারেন। একটি নম্বর শুধু একটি অ্যাকাউন্টের সঙ্গে যুক্ত থাকতে পারে, অন্যের নম্বর ব্যবহার করা নিষিদ্ধ। সাইটে বয়স বা পরিচয়পত্র যাচাই করা হয় না, তবে ১৮ বছরের কম বয়সীরা লেনদেনের আগে অভিভাবককে জানাবেন।",
      ],
      en: [
        "Sign-in is with a Google account only. One person should keep one account. You are responsible for everything done with your account, so never share your Google sign-in with anyone and never use someone else's account.",
        "You may add a phone number. One number can be linked to one account only, and using someone else's number is prohibited. The site does not verify age or identity documents, but users under 18 should tell a guardian before a deal.",
      ],
    },
    {
      id: "fees",
      bnHeading: "ফি ও কমিশন",
      enHeading: "Fees and commission",
      bn: [
        "সেবাটি বিনামূল্যে। বিজ্ঞাপন দেওয়া বা লেনদেনের জন্য কোনো কমিশন বা লিস্টিং ফি নেই। ক্রেতা ও বিক্রেতা নিজেদের মধ্যে যে দামে রাজি হন, সেই টাকা সরাসরি তাদের মধ্যেই লেনদেন হয়, হাতবদলের মাধ্যমে নয়।",
        "সাইট চালু রাখতে স্বেচ্ছায় অনুদান দেওয়া যায়, তবে অনুদান কোনো ফি নয় এবং অনুদান দিলে কোনো বাড়তি সুবিধা পাওয়া যায় না।",
      ],
      en: [
        "The service is free. There is no commission and no listing fee for posting or for a deal. The price agreed between buyer and seller is paid directly between them, not through HatBodol.",
        "You may donate voluntarily to keep the site running, but a donation is not a fee and buys no extra benefit.",
      ],
    },
    {
      id: "listing-rules",
      bnHeading: "বিজ্ঞাপন দেওয়ার নিয়ম",
      enHeading: "Listing rules",
      bn: [
        "শুধু নিজের জিনিসের, অথবা বিক্রির অধিকার আছে এমন জিনিসের বিজ্ঞাপন দিন। শিরোনাম, দাম, অবস্থা, এলাকা ও বিবরণ সঠিকভাবে লিখুন। ছবি আসল জিনিসেরই হতে হবে, অন্যের ছবি বা ইন্টারনেট থেকে নেওয়া ছবি দিয়ে বিভ্রান্ত করা যাবে না।",
        [
          "বিজ্ঞাপনের বিবরণে ফোন নম্বর, ঠিকানা বা সামাজিক যোগাযোগের আইডি দেওয়া যাবে না। যোগাযোগ হয় সাইটের প্রস্তাবের মাধ্যমে।",
          "জিনিস বিক্রি হয়ে গেলে বা আর পাওয়া না গেলে বিজ্ঞাপনটি হালনাগাদ করুন বা সরিয়ে নিন।",
          "একই বিজ্ঞাপন বারবার দিয়ে বা ভুল ক্যাটাগরিতে দিয়ে সাইট ভরিয়ে ফেলা যাবে না। পোস্টের সীমা থাকলে তা প্রযোজ্য হবে।",
        ],
      ],
      en: [
        "List only your own items, or items you have the right to sell. Write the title, price, condition, area and description accurately. Photos must be of the actual item; do not mislead anyone with someone else's photos or images taken from the internet.",
        [
          "Do not put phone numbers, addresses or social media IDs in a listing description. Contact happens through proposals on the site.",
          "When an item is sold or no longer available, update or remove the listing.",
          "Do not flood the site with duplicate listings or listings in the wrong category. Posting limits, where shown, apply.",
        ],
      ],
    },
    {
      id: "prohibited",
      bnHeading: "নিষিদ্ধ জিনিস ও আচরণ",
      enHeading: "Prohibited items and conduct",
      bn: [
        "নিচের জিনিস ও আচরণ সম্পূর্ণ নিষিদ্ধ:",
        [
          "চোরাই, নকল, পাইরেটেড বা অবৈধ জিনিস, এবং আইন অনুযায়ী বিক্রি নিষিদ্ধ এমন যেকোনো জিনিস।",
          "প্রতারণা, ভুয়া বিজ্ঞাপন, ভুয়া তথ্য, অন্যের পরিচয় বা ছবি ব্যবহার, এবং অগ্রিম টাকা নিয়ে পালানোর চেষ্টা।",
          "হয়রানি, হুমকি, গালাগালি, বৈষম্যমূলক আচরণ এবং অন্যের ব্যক্তিগত তথ্য প্রকাশ করা।",
          "স্প্যাম, অপ্রাসঙ্গিক বিজ্ঞাপন, সাইটের নিয়ম ফাঁকি দিয়ে বাইরে লেনদেনে টানার চেষ্টা, এবং রিপোর্ট বা পর্যালোচনা ব্যবস্থার অপব্যবহার।",
          "সাইটের নিরাপত্তা ভাঙার, অন্যের অ্যাকাউন্টে ঢোকার বা সেবা ব্যাহত করার যেকোনো চেষ্টা।",
        ],
      ],
      en: [
        "The following items and conduct are strictly prohibited:",
        [
          "Stolen, counterfeit, pirated or illegal items, and anything whose sale is prohibited by law.",
          "Fraud, fake listings, false information, using someone else's identity or photos, and any attempt to take advance money and disappear.",
          "Harassment, threats, abuse, discriminatory conduct, and publishing someone else's personal information.",
          "Spam, irrelevant advertising, trying to pull deals outside the site to bypass its rules, and abusing the report or review systems.",
          "Any attempt to break the site's security, enter someone else's account, or disrupt the service.",
        ],
      ],
    },
    {
      id: "review-and-resubmit",
      bnHeading: "পর্যালোচনা ও পুনরায় জমা",
      enHeading: "Review and resubmission",
      bn: [
        "বিজ্ঞাপন প্রকাশের আগে প্রশাসক পর্যালোচনা করতে পারেন। পর্যালোচনায় থাকা বিজ্ঞাপন সার্বজনীন তালিকায় দেখা যায় না। নিয়ম না মানলে বিজ্ঞাপন প্রত্যাখ্যান, লুকানো বা মুছে দেওয়া হতে পারে এবং কারণ জানিয়ে নোট দেওয়া হতে পারে।",
        "প্রত্যাখ্যাত বিজ্ঞাপন ঠিক করে আবার জমা দেওয়া যায়। পুনরায় জমা দিলেই যে অনুমোদন মিলবে, তার নিশ্চয়তা নেই। বারবার নিয়ম ভঙ্গ করলে অ্যাকাউন্টের বিরুদ্ধে ব্যবস্থা নেওয়া হতে পারে।",
      ],
      en: [
        "A listing may be reviewed by an admin before it goes live. A listing under review does not appear in the public feed. Listings that break the rules may be rejected, hidden or removed, and a note explaining the reason may be given.",
        "A rejected listing can be fixed and resubmitted. Resubmission does not guarantee approval. Repeated rule breaking may lead to action against the account.",
      ],
    },
    {
      id: "proposals-and-reserve",
      bnHeading: "প্রস্তাব, রিজার্ভ ও বিক্রি",
      enHeading: "Proposals, reserve and sale",
      bn: [
        "ক্রেতা প্রস্তাব পাঠান: প্রস্তাবিত দাম, দেখা করার জায়গা, পছন্দের সময় ও একটি বার্তা। বিক্রেতা প্রস্তাব গ্রহণ করতে, প্রত্যাখ্যান করতে, অথবা একজন ক্রেতার জন্য জিনিসটি রিজার্ভ করতে পারেন। রিজার্ভ হলে বিজ্ঞাপনটি ৭২ ঘণ্টার জন্য সার্বজনীন তালিকা থেকে সরে যায়।",
        "৭২ ঘণ্টায় লেনদেন সম্পন্ন বা ছেড়ে দেওয়া না হলে বিজ্ঞাপনটি বিক্রি হয়েছে বলে ধরা অবস্থায় যায়। বিক্রেতা চাইলে ৭ দিনের মধ্যে তা আবার সক্রিয় করতে পারেন, এরপর তা বিক্রি হিসেবেই থাকে। বিক্রি সম্পন্ন হলে বা আগে ছেড়ে দিতে চাইলে বিক্রেতা বা ক্রেতা সাইটে তা চিহ্নিত করবেন, যাতে অন্যরা বিভ্রান্ত না হন।",
        "প্রস্তাব গ্রহণ বা রিজার্ভ মানে দেখা করে যাচাইয়ের ব্যবস্থা। আসল লেনদেন হয় সামনাসামনি জিনিস দেখে ও টাকা দিয়ে।",
      ],
      en: [
        "A buyer sends a proposal: the offered price, a meetup point, a preferred time and a message. The seller may accept a proposal, decline it, or reserve the item for one buyer. When reserved, the listing leaves the public feed for 72 hours.",
        "If the deal is not completed or released within 72 hours, the listing moves to an assumed-sold state. The seller can reactivate it within 7 days; after that it stays sold. When a sale is completed or released early, the seller or buyer should mark it on the site so others are not misled.",
        "Accepting or reserving a proposal is an arrangement to meet and inspect. The actual deal happens face to face, by seeing the item and paying for it.",
      ],
    },
    {
      id: "contact-sharing",
      bnHeading: "যোগাযোগের তথ্য শেয়ার করা",
      enHeading: "Sharing contact details",
      bn: [
        "যোগাযোগের তথ্য শেয়ার হয় শুধু প্রস্তাব গৃহীত বা রিজার্ভ হওয়ার পর, লেনদেনের অপর পক্ষের সঙ্গে। বিক্রেতা গ্রহণের সময় নম্বর শেয়ার বন্ধ রাখতে পারেন।",
        "অন্যের ফোন নম্বর বা যোগাযোগের তথ্য শুধু সেই লেনদেনের জন্যই ব্যবহার করবেন। তা প্রকাশ করা, অন্য কাজে ব্যবহার করা, স্প্যাম বা হয়রানি করা নিষিদ্ধ।",
      ],
      en: [
        "Contact details are shared only after a proposal is accepted or reserved, and only with the other party to that deal. The seller may keep number sharing off while accepting.",
        "Use another person's phone number or contact details only for that deal. Publishing them, using them for anything else, spamming or harassing is prohibited.",
      ],
    },
    {
      id: "safety-and-no-advance",
      bnHeading: "নিরাপত্তা ও অগ্রিম পেমেন্ট নয়",
      enHeading: "Safety and no advance payment",
      bn: [
        "কোনো অগ্রিম পেমেন্ট নয়। বিকাশ, ব্যাংক বা অন্য কোনো মাধ্যমে আগাম টাকা পাঠাবেন না, কেউ চাইলেও না। জিনিস হাতে দেখে, যাচাই করে, সামনাসামনি নগদে লেনদেন করুন। আগাম টাকা দিয়ে প্রতারিত হলে তার দায় হাতবদলের নয়, তবে রিপোর্ট করলে আমরা যাচাই করে ব্যবস্থা নেব।",
        "জনসমাগমের জায়গায়, দিনের বেলায় দেখা করুন। প্রয়োজনে বন্ধুকে সঙ্গে নিন বা কোথায় যাচ্ছেন জানিয়ে যান। সন্দেহ হলে লেনদেন বাতিল করুন। জরুরি প্রয়োজনে ৯৯৯ নম্বরে কল করুন।",
      ],
      en: [
        "Never pay in advance. Do not send money early by bKash, bank or any other channel, even if someone asks. Inspect the item in person and pay in cash, face to face. HatBodol is not responsible if you are cheated after paying in advance, but if you report it we will check and act.",
        "Meet in a public place during the day. Bring a friend or tell someone where you are going. Cancel the deal if anything feels wrong. In an emergency, call 999.",
      ],
    },
    {
      id: "donations",
      bnHeading: "অনুদান",
      enHeading: "Donations",
      bn: [
        "অনুদান সম্পূর্ণ স্বেচ্ছামূলক এবং সাইট চালু রাখার খরচে সাহায্যের জন্য। অনুদানের বিনিময়ে কোনো পণ্য, সেবা, সুবিধা বা অগ্রাধিকার দেওয়া হয় না।",
        "অনুদান পাঠিয়ে ট্রানজেকশন আইডি (TrxID) ও টাকার পরিমাণ জমা দিলে, পেমেন্ট যাচাই চালু থাকলে তা সার্ভার থেকে যাচাই করা হয়। অনুদানের পরিমাণ সার্বজনীনভাবে দেখানো হয় না। নাম প্রকাশ করা আপনার সম্মতির ওপর নির্ভর করে। অনুদান সাধারণত ফেরতযোগ্য নয়, তবে ভুল হলে সহায়তা পেজের মাধ্যমে জানান, আমরা দেখব।",
      ],
      en: [
        "Donations are fully voluntary and help cover the cost of running the site. No goods, services, benefits or priority are given in return for a donation.",
        "After sending a donation, you submit the transaction ID (TrxID) and the amount. When payment verification is enabled, it is verified from our server. The donation amount is never shown publicly. Sharing your name is your choice. Donations are generally not refundable, but if something went wrong, let us know through the Support page and we will look into it.",
      ],
    },
    {
      id: "user-content",
      bnHeading: "আপনার কনটেন্ট ও ব্যবহারের অনুমতি",
      enHeading: "Your content and licence to display it",
      bn: [
        "আপনার বিজ্ঞাপনের লেখা ও ছবির মালিকানা আপনারই থাকে। বিজ্ঞাপন প্রকাশ করে আপনি হাতবদলকে সেবা চালানোর প্রয়োজনে সেই কনটেন্ট সংরক্ষণ, দেখানো, আকার বদলানো ও ফরম্যাট ঠিক করার, এবং প্রশাসনিক পর্যালোচনা ও প্রশাসক চালু করলে সার্বজনীন Telegram চ্যানেলে বিজ্ঞাপনটি প্রচারের জন্য অ-একচেটিয়া, রয়্যালটি-মুক্ত অনুমতি দিচ্ছেন।",
        "আপনি নিশ্চিত করছেন যে কনটেন্টটি আপনার নিজের বা তা প্রকাশের অধিকার আপনার আছে এবং তা কারো অধিকার লঙ্ঘন করে না। বিজ্ঞাপন মুছে ফেললে এই অনুমতি শেষ হয়, তবে ইতিমধ্যে শেয়ার হয়ে যাওয়া কপি, অডিট রেকর্ড এবং গোপনীয়তা নীতিতে বলা পরিষ্কার করার সময় পর্যন্ত থাকা কপি এর বাইরে থাকতে পারে।",
      ],
      en: [
        "You keep ownership of your listing text and photos. By publishing a listing, you give HatBodol a non-exclusive, royalty-free licence to store, display, resize and reformat that content as needed to run the service, and to share the listing for admin review and, if the admin enables it, promotion on a public Telegram channel.",
        "You confirm that the content is yours or that you have the right to publish it, and that it does not infringe anyone's rights. This licence ends when you delete the listing, except for copies already shared, audit records, and copies kept until the cleanup periods described in the Privacy Policy.",
      ],
    },
    {
      id: "moderation",
      bnHeading: "মডারেশন ও অ্যাকাউন্ট ব্যবস্থা",
      enHeading: "Moderation and account action",
      bn: [
        "নিয়ম ভঙ্গ, প্রতারণা বা নিরাপত্তার ঝুঁকি দেখলে প্রশাসক বিজ্ঞাপন লুকাতে, প্রত্যাখ্যান করতে বা মুছতে পারেন, প্রস্তাব বাতিল করতে পারেন, ফোন নম্বর খুলে দিতে পারেন, অথবা অ্যাকাউন্ট সাময়িক বা স্থায়ীভাবে বন্ধ করতে পারেন। গুরুতর ক্ষেত্রে আগাম নোটিশ ছাড়াই ব্যবস্থা নেওয়া হতে পারে।",
        "কোনো বিজ্ঞাপন বা ব্যবহারকারী সন্দেহজনক মনে হলে কারণ ও বিবরণ দিয়ে রিপোর্ট করুন। আপনার বিরুদ্ধে নেওয়া ব্যবস্থা ভুল মনে হলে সহায়তা পেজের মাধ্যমে পুনর্বিবেচনার অনুরোধ করতে পারেন।",
      ],
      en: [
        "If rules are broken, or fraud or a safety risk is found, an admin may hide, reject or remove a listing, cancel a proposal, unbind a phone number, or suspend an account temporarily or permanently. Serious cases may be acted on without prior notice.",
        "If any listing or user looks suspicious, report it with a reason and details. If you believe action taken against you was wrong, you may ask for a review through the Support page.",
      ],
    },
    {
      id: "availability",
      bnHeading: "সেবার প্রাপ্যতা ও পরিবর্তন",
      enHeading: "Availability and changes to the service",
      bn: [
        "সেবাটি যেমন আছে, তেমন দেওয়া হয়। রক্ষণাবেক্ষণ, কারিগরি সমস্যা বা অন্য কারণে সেবা সাময়িক বন্ধ থাকতে পারে, সুবিধা বদলাতে বা বন্ধ হতে পারে। নিরবচ্ছিন্ন সেবার নিশ্চয়তা দেওয়া হয় না।",
      ],
      en: [
        "The service is provided as is. It may be paused for maintenance or technical problems, and features may change or be removed. Uninterrupted service is not guaranteed.",
      ],
    },
    {
      id: "liability",
      bnHeading: "দায়ের সীমা",
      enHeading: "Limitation of liability",
      bn: [
        "বিজ্ঞাপনের তথ্যের সত্যতা, জিনিসের মান, অন্য ব্যবহারকারীর আচরণ, লেনদেনের নিরাপত্তা বা লেনদেন থেকে হওয়া কোনো ক্ষতির জন্য হাতবদল দায়ী নয়। নিজে যাচাই করে, নিরাপদ জায়গায় দেখা করে লেনদেন করা আপনার দায়িত্ব।",
        "আইন অনুযায়ী যে দায় সীমিত করা যায় না, এই শর্ত দিয়ে তা সীমিত করা হচ্ছে না।",
      ],
      en: [
        "HatBodol is not liable for the truth of listings, the quality of items, the conduct of other users, the safety of a deal, or any loss arising from a deal. Checking the item yourself and meeting in a safe place is your responsibility.",
        "Nothing in these terms limits liability that cannot be limited under applicable law.",
      ],
    },
    {
      id: "governing-notes",
      bnHeading: "প্রযোজ্য আইন ও বিরোধ মীমাংসা",
      enHeading: "Applicable law and resolving disputes",
      bn: [
        "হাতবদল বাংলাদেশের ছাত্রছাত্রীদের জন্য পরিচালিত একটি স্থানীয় সেবা এবং এই শর্তাবলি বাংলাদেশের আইনের আলোকে পড়তে হবে। কোনো সমস্যা হলে প্রথমে সহায়তা পেজের মাধ্যমে আমাদের জানান, আমরা সদিচ্ছায় মীমাংসার চেষ্টা করব। ক্রেতা ও বিক্রেতার মধ্যকার লেনদেনের বিরোধ মূলত তাদের নিজেদের মধ্যেই মীমাংসা করতে হবে।",
      ],
      en: [
        "HatBodol is a local service run for students in Bangladesh, and these terms are to be read under the laws of Bangladesh. If a problem arises, first let us know through the Support page and we will try to resolve it in good faith. Disputes over a deal between a buyer and a seller are primarily for them to resolve between themselves.",
      ],
    },
    {
      id: "changes",
      bnHeading: "শর্তের পরিবর্তন",
      enHeading: "Changes to these terms",
      bn: [
        "এই শর্তাবলি সময় সময় পরিবর্তন হতে পারে। গুরুত্বপূর্ণ পরিবর্তন হলে সাইটে জানানো হবে এবং এই পেজে কার্যকর তারিখ বদলে দেওয়া হবে। পরিবর্তনের পর সাইট ব্যবহার চালিয়ে গেলে নতুন শর্ত প্রযোজ্য হবে।",
      ],
      en: [
        "These terms may change from time to time. Significant changes will be announced on the site and the effective date on this page will be updated. Continued use of the site after a change means the new terms apply.",
      ],
    },
    {
      id: "contact",
      bnHeading: "যোগাযোগ",
      enHeading: "Contact",
      bn: [
        "এই শর্তাবলি নিয়ে প্রশ্ন থাকলে সহায়তা পেজের মাধ্যমে জানান। এই পেজে বা সাইটের ফুটারে যোগাযোগের ইমেইল দেখানো থাকলে সেই ইমেইলেও লিখতে পারেন।",
      ],
      en: [
        "For questions about these terms, contact us through the Support page. If a contact email is shown on this page or in the site footer, you may also write to that email.",
      ],
    },
  ],
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

function bnNum(n: number): string {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) =>
        Array.isArray(block) ? (
          <ul
            key={i}
            className="mt-3 list-disc space-y-2 pl-6 text-[15px] leading-relaxed text-muted marker:text-accent"
          >
            {block.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={i} className="mt-3 text-[15px] leading-relaxed text-muted">
            {block}
          </p>
        ),
      )}
    </>
  );
}

function LanguagePart({
  doc,
  lang,
}: {
  doc: LegalDoc;
  lang: "bn" | "en";
}) {
  const isBn = lang === "bn";
  return (
    <section lang={lang} aria-label={isBn ? "বাংলা" : "English"}>

      <nav
        aria-label={isBn ? "সূচিপত্র" : "Contents"}
        className="mt-5 rounded-lg border border-line bg-surface p-5"
      >
        <div className="text-[14px] font-bold">
          {isBn ? "সূচিপত্র" : "Contents"}
        </div>
        <ol className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {doc.sections.map((section, i) => (
            <li key={section.id} className="text-[14px]">
              <a
                href={`#${lang}-${section.id}`}
                className="text-muted hover:text-accent"
              >
                <span className="font-semibold text-accent">
                  {isBn ? bnNum(i + 1) : i + 1}.
                </span>{" "}
                {isBn ? section.bnHeading : section.enHeading}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-6 grid gap-4">
        {doc.sections.map((section, i) => (
          <article
            key={section.id}
            id={`${lang}-${section.id}`}
            className="scroll-mt-24 rounded-lg border border-line bg-surface p-5 md:p-6"
          >
            <h3 className="flex items-center gap-2.5 text-[17px] font-bold">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-s text-[13px] font-bold text-accent">
                {isBn ? bnNum(i + 1) : i + 1}
              </span>
              {isBn ? section.bnHeading : section.enHeading}
            </h3>
            <Blocks blocks={isBn ? section.bn : section.en} />
          </article>
        ))}
      </div>
    </section>
  );
}

export default function LegalDocument({
  kind,
  contactEmail,
  initialLang,
}: {
  kind: "privacy" | "terms";
  contactEmail?: string | null;
  initialLang?: Lang | null;
}) {
  const doc = kind === "privacy" ? PRIVACY : TERMS;
  const otherHref = kind === "privacy" ? "/terms" : "/privacy";
  const email = contactEmail?.trim() ? contactEmail.trim() : null;
  const lang = useLang();
  const setLang = useSetLang();
  const isBn = lang === "bn";

  // A ?lang= link (hreflang, reviewer, shared link) opens that
  // version and syncs the site language to match.
  useEffect(() => {
    if (initialLang && initialLang !== lang) setLang(initialLang);
    // Only on first mount for the incoming link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchLang = (next: Lang) => {
    setLang(next);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", next);
      url.hash = "";
      window.history.replaceState(null, "", url);
    } catch {
      /* ignore */
    }
  };

  const linkClass =
    "inline-flex h-11 items-center rounded-[6px] border border-line px-4 text-[14px] font-semibold hover:bg-surface2";

  return (
    <div className="container pt-8 pb-12 md:pt-12 md:pb-16" lang={lang}>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-muted"
      >
        <Link href="/" className="hover:text-accent">
          {isBn ? "হোম" : "Home"}
        </Link>
        <span aria-hidden>/</span>
        <Link href="/privacy" className="hover:text-accent">
          {isBn ? "গোপনীয়তা নীতি" : "Privacy Policy"}
        </Link>
        <span aria-hidden>/</span>
        <Link href="/terms" className="hover:text-accent">
          {isBn ? "শর্তাবলি" : "Terms & Conditions"}
        </Link>
      </nav>

      <header className="mt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[14px] font-bold tracking-wide text-accent">
              {isBn ? "হাতবদল" : "HatBodol"}
            </p>
            <h1 className="mt-2 font-serif text-[30px] font-bold leading-tight md:text-[40px]">
              {isBn ? doc.bnTitle : doc.enTitle}
            </h1>
            <p className="mt-3">
              <span className="inline-flex items-center rounded-full bg-accent-s px-3 py-1 text-[14px] font-semibold text-accent">
                {isBn ? EFFECTIVE_BN : EFFECTIVE_EN}
              </span>
            </p>
          </div>
          <div className="w-44 shrink-0">
            <Segmented
              items={["বাংলা", "English"]}
              active={isBn ? 0 : 1}
              onChange={(i) => switchLang(i === 0 ? "bn" : "en")}
            />
          </div>
        </div>
        <p className="mt-5 text-[16px] leading-relaxed">
          {isBn ? doc.bnIntro : doc.enIntro}
        </p>
      </header>

      <section
        aria-label={isBn ? "সংক্ষেপে" : "In short"}
        className="mt-8 rounded-lg border border-accent/30 bg-accent-s/40 p-5 md:p-6"
      >
        <h2 className="text-[16px] font-bold">
          {isBn ? "সংক্ষেপে" : "In short"}
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-[15px] leading-relaxed marker:text-accent">
          {(isBn ? doc.bnSummary : doc.enSummary).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <LanguagePart doc={doc} lang={lang} />
      </div>

      <section className="mt-12 rounded-lg border border-line bg-surface p-5 md:p-6">
        <h2 className="text-[17px] font-bold">
          {isBn ? "যোগাযোগ" : "Contact"}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          {isBn
            ? `প্রশ্ন থাকলে সহায়তা পেজের মাধ্যমে জানান${email ? ", অথবা নিচের ইমেইলে লিখুন" : ""}।`
            : `For questions, contact us through the Support page${email ? ", or write to the email below" : ""}.`}
        </p>
        {email && (
          <p className="mt-3 text-[15px]">
            <a
              href={`mailto:${email}`}
              className="font-semibold text-accent hover:underline"
            >
              {email}
            </a>
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/" className={linkClass}>
            {isBn ? "হোম" : "Home"}
          </Link>
          <Link href={otherHref} className={linkClass}>
            {kind === "privacy"
              ? isBn
                ? "শর্তাবলি"
                : "Terms & Conditions"
              : isBn
                ? "গোপনীয়তা নীতি"
                : "Privacy Policy"}
          </Link>
          <Link href="/support" className={linkClass}>
            {isBn ? "সহায়তা" : "Support"}
          </Link>
        </div>
      </section>
    </div>
  );
}
