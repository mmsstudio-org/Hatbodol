"use client";

import Link from "next/link";
import { num, useLang, useT2 } from "@/lib/i18n";
import { Badge, Icon } from "@/components/ui";

type Kind = "privacy" | "terms";
type Pair = [string, string];

// Each section has a heading and one or more paragraphs. Bangla is
// the primary text; English is a short summary for the EN toggle.
// No contact email or phone number is listed here, because HatBodol
// has no published contact address yet: questions go through the
// Support page and the in-app report flow.

const CONTENT: Record<
  Kind,
  { title: Pair; intro: Pair; sections: [Pair, Pair[]][] }
> = {
  privacy: {
    title: ["গোপনীয়তা নীতি", "Privacy Policy"],
    intro: [
      "হাতবদল ময়মনসিংহের ছাত্রছাত্রীদের জন্য একটি স্থানীয় বই কেনাবেচার বোর্ড। এই নীতিতে আমরা কী তথ্য সংগ্রহ করি, কেন করি, কাদের সঙ্গে শেয়ার করি এবং আপনি কীভাবে আপনার তথ্য নিয়ন্ত্রণ করতে পারেন, তা পরিষ্কার করে বলা হয়েছে।",
      "HatBodol is a local book exchange board for the students of Mymensingh. This policy explains what information we collect, why, who we share it with, and how you can control it.",
    ],
    sections: [
      [
        ["আমরা কারা", "Who we are"],
        [
          [
            "হাতবদল একটি পিয়ার-টু-পিয়ার মার্কেটপ্লেস। ছাত্রছাত্রীরা এখানে নিজের পুরনো বই বা অন্য জিনিসের বিজ্ঞাপন দেন, আর ক্রেতারা সরাসরি প্রস্তাব পাঠিয়ে সামনাসামনি দেখা করে লেনদেন করেন। হাতবদল নিজে বই কেনে না, বেচে না, আর লেনদেনের কোনো পক্ষও নয়।",
            "HatBodol is a peer-to-peer marketplace. Students list their own used books or other items, buyers send proposals, and the deal happens face to face. HatBodol does not buy or sell books and is not a party to any deal.",
          ],
        ],
      ],
      [
        ["আমরা কী তথ্য সংগ্রহ করি", "What we collect"],
        [
          [
            "গুগল লগইন: আপনি গুগল দিয়ে লগইন করলে আমরা আপনার নাম, ইমেইল ঠিকানা ও প্রোফাইল ছবি পাই। গুগল পাসওয়ার্ড আমরা কখনো দেখি না, আর গুগলের অন্য কোনো তথ্য (যেমন আপনার ইমেইল বা ড্রাইভের ফাইল) আমরা সংগ্রহ করি না।",
            "Google login: when you sign in with Google we receive your name, email address and profile photo. We never see your Google password and we do not collect anything else from your Google account.",
          ],
          [
            "আপনি যা দেন: আপনার এলাকা, ভাষা ও থিম পছন্দ, ফোন নম্বর (যদি যোগ করেন), বিজ্ঞাপনের শিরোনাম, বিবরণ, ছবি, দাম, প্রস্তাবের বার্তা ও দেখা করার জায়গা, রিপোর্টের বিবরণ, এবং অনুদান দিলে আপনার বিকাশ নম্বর ও ট্রানজেকশন আইডি (TrxID)।",
            "What you provide: your area, language and theme preferences, phone number (if you add one), listing titles, descriptions, photos, prices, proposal messages and meetup points, report details, and, if you donate, your bKash number and transaction ID (TrxID).",
          ],
          [
            "স্বয়ংক্রিয় তথ্য: নিরাপত্তা ও সমস্যা খুঁজে বের করার জন্য সার্ভার লগে আপনার ব্যবহারের সাধারণ রেকর্ড (যেমন কোন পেজ খোলা হয়েছে, কখন) থাকতে পারে। বিজ্ঞাপনের জন্য আপনার তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি করা হয় না।",
            "Automatic data: server logs may keep basic usage records (such as which pages were opened and when) for security and troubleshooting. Your data is never sold for advertising.",
          ],
          [
            "অ্যানালিটিক্স ও কুকি: সাইট কতজন ব্যবহার করেন, কোন পেজ বেশি দেখা হয়, কত পোস্ট, প্রস্তাব, বিক্রি ও অনুদান হয়, তা বুঝতে আমরা Firebase Analytics (Google) ব্যবহার করতে পারি। এতে পেজ ও মডিউল দেখা, ব্লগ, গ্যালারি, সহায়তা ও নিরাপত্তা পেজ দেখা, পোস্ট, প্রস্তাব, বিক্রি এবং যাচাই হওয়া অনুদানের পরিমাণের মতো ঘটনা, ডিভাইস ও ব্রাউজারের সাধারণ তথ্য, আনুমানিক এলাকা এবং _ga কুকি থাকতে পারে। আপনার নাম, ইমেইল, ফোন নম্বর, ঠিকানা বা TrxID Analytics-এ পাঠানো হয় না। বিজ্ঞাপনের জন্য ব্যক্তিগতকরণ চালু করা হয় না।",
            "Analytics and cookies: we may use Firebase Analytics (Google) to understand visits, page and module views, blog, gallery, support and safety views, posts, proposals, sales and verified donation amounts, together with general device and browser information, approximate location and _ga cookies. Your name, email, phone number, address and TrxID are never sent to Analytics. Ad personalization is not enabled.",
          ],
        ],
      ],
      [
        ["তথ্য কীভাবে ব্যবহার করি", "How we use it"],
        [
          [
            "আপনার তথ্য শুধু হাতবদল চালানোর কাজে ব্যবহার হয়: বিজ্ঞাপন দেখানো, প্রস্তাব পৌঁছে দেওয়া, লেনদেনের অগ্রগতি জানানো, রিপোর্ট যাচাই করা, অনুদান যাচাই করা, আর নিয়ম ভঙ্গকারী অ্যাকাউন্টের বিরুদ্ধে ব্যবস্থা নেওয়া।",
            "Your information is used only to run HatBodol: showing listings, delivering proposals, updating you on a deal, checking reports and donations, and acting against accounts that break the rules.",
          ],
          [
            "আপনি বিক্রেতা হলে, প্রস্তাব গ্রহণের সময় ফোন নম্বর শেয়ার করার অপশন চালু রাখলে তবেই ক্রেতা আপনার নম্বর দেখতে পাবেন। আপনি ক্রেতা হলে, প্রস্তাব গৃহীত হলে আপনার দেওয়া যোগাযোগ বা অ্যাকাউন্টের ফোন নম্বর বিক্রেতা দেখতে পাবেন। তার আগে ফোন নম্বর কোনো সার্বজনীন বিজ্ঞাপনে দেখানো হয় না।",
            "If you are the seller, the buyer sees your phone number only when you keep contact sharing on while accepting. If you are the buyer, the seller sees your proposal contact or account phone after acceptance. Before that, phone numbers never appear on public listings.",
          ],
        ],
      ],
      [
        ["তথ্য কাদের সঙ্গে শেয়ার হয়", "Who we share it with"],
        [
          [
            "আমরা আপনার ব্যক্তিগত তথ্য বিক্রি করি না, ভাড়া দিই না, আর বিজ্ঞাপনদাতাদের সঙ্গে শেয়ার করি না। তথ্য শেয়ার হয় শুধু প্রয়োজনীয় ক্ষেত্রে: লেনদেনের জন্য সংশ্লিষ্ট ক্রেতা বা বিক্রেতার সঙ্গে, আইনগত বাধ্যবাধকতা থাকলে সংশ্লিষ্ট কর্তৃপক্ষের সঙ্গে, আর সার্ভার, ডাটাবেস ও Firebase Analytics-এর মতো সেবাদাতার সঙ্গে, যারা শুধু সেবা চালানো ও ব্যবহার বোঝার জন্য তথ্য প্রক্রিয়া করে।",
            "We do not sell, rent or share your personal information with advertisers. It is shared only where needed: with the other party of a deal, with the relevant authority when the law requires it, and with service providers such as our server, database and Firebase Analytics, who process it only to run and understand the service.",
          ],
          [
            "ছবির ক্ষেত্রে: আপনি আপলোড করা ছবি আমাদের স্টোরেজে থাকে; গুগল ড্রাইভ লিংক দিলে ছবিটি ড্রাইভ থেকেই দেখানো হয়, আমরা তা ডাউনলোড বা সংরক্ষণ করি না।",
            "Photos: uploaded photos live in our storage; if you give a Google Drive link, the photo is shown directly from Drive and we do not download or store it.",
          ],
        ],
      ],
      [
        ["তথ্য কতদিন থাকে", "How long we keep it"],
        [
          [
            "আপনার অ্যাকাউন্ট যতদিন সক্রিয় থাকে, ততদিন আপনার তথ্য থাকে। অ্যাকাউন্ট মুছতে চাইলে সহায়তা পেজ থেকে জানান; যাচাইয়ের পর আপনার প্রোফাইল, বিজ্ঞাপন ও প্রস্তাব মুছে দেওয়া হবে। আইনগত বা নিরাপত্তার কারণে কিছু রেকর্ড (যেমন অডিট লগ ও অনুদানের রেকর্ড) আরও কিছুদিন রাখতে হতে পারে।",
            "Your information stays while your account is active. To delete your account, let us know through the Support page; after verification your profile, listings and proposals will be removed. Some records (such as audit logs and donation records) may be kept longer for legal or safety reasons.",
          ],
        ],
      ],
      [
        ["শিশু ও কিশোর ব্যবহারকারী", "Younger users"],
        [
          [
            "হাতবদলে বয়সের কোনো বাধা নেই; ১৭ বছরের কলেজ ছাত্রও বই কিনতে বা বেচতে পারে। তবে ১৮ বছরের কম বয়সী ব্যবহারকারীদের লেনদেনের সময় অভিভাবককে জানানো এবং জনসমাগমের জায়গায় দেখা করা উচিত। আমরা শিশুদের তথ্য আলাদাভাবে সংগ্রহ করি না।",
            "There is no age barrier on HatBodol; a 17-year-old college student can buy or sell books. Users under 18 should tell a guardian before a deal and always meet in a public place. We do not collect children's data separately.",
          ],
        ],
      ],
      [
        ["নিরাপত্তা ব্যবস্থা", "Security"],
        [
          [
            "গোপন তথ্য (যেমন সাইট সেটিংসের চাবি) এনক্রিপ্ট করে রাখা হয়। লগইন শুধু গুগলের মাধ্যমে হয় বলে আমরা কোনো পাসওয়ার্ড সংরক্ষণ করি না। তবু কোনো অনলাইন সেবাই সম্পূর্ণ নিরাপদ নয়; সন্দেহজনক কিছু দেখলে রিপোর্ট করুন, আমরা যাচাই করে ব্যবস্থা নিই।",
            "Secrets (such as site settings keys) are stored encrypted. Because login is Google-only, we store no passwords. No online service is fully safe, so if you spot anything suspicious, report it and we will check and act.",
          ],
        ],
      ],
      [
        ["আপনার অধিকার", "Your rights"],
        [
          [
            "আপনি যেকোনো সময় আপনার প্রোফাইল ও ফোন নম্বর হালনাগাদ করতে পারেন, নিজের বিজ্ঞাপন মুছতে পারেন, আর অ্যাকাউন্ট মোছার অনুরোধ করতে পারেন। আপনার তথ্য কীভাবে ব্যবহার হচ্ছে, তা জানতে সহায়তা পেজ থেকে প্রশ্ন করতে পারেন।",
            "You can update your profile and phone number at any time, delete your own listings, and request account deletion. If you want to know how your data is used, ask through the Support page.",
          ],
        ],
      ],
      [
        ["নীতির পরিবর্তন", "Changes to this policy"],
        [
          [
            "এই নীতি সময় সময় হালনাগাদ হতে পারে। গুরুত্বপূর্ণ পরিবর্তন হলে সাইটে জানানো হবে, আর পরিবর্তনের পর সাইট ব্যবহার করলে নতুন নীতি মেনে নেওয়া হয়েছে বলে ধরা হবে।",
            "This policy may be updated from time to time. Significant changes will be announced on the site, and continued use after a change means you accept the new policy.",
          ],
        ],
      ],
      [
        ["যোগাযোগ", "Contact"],
        [
          [
            "গোপনীয়তা নিয়ে কোনো প্রশ্ন থাকলে সহায়তা পেজ থেকে জানান, অথবা সাইটের ভেতরে রিপোর্ট করুন। আপনার বার্তা শুধু প্রশাসক দেখেন।",
            "For privacy questions, write through the Support page or report from inside the site. Only an admin sees your message.",
          ],
        ],
      ],
    ],
  },
  terms: {
    title: ["শর্তাবলি", "Terms & Conditions"],
    intro: [
      "হাতবদল ব্যবহার করলে আপনি নিচের শর্তাবলি মেনে নিচ্ছেন। এটি ময়মনসিংহের ছাত্রছাত্রীদের জন্য একটি বিনামূল্যের স্থানীয় বোর্ড; লেনদেন হয় সামনাসামনি, আর কোনো অগ্রিম পেমেন্ট নেই। অনুগ্রহ করে মনোযোগ দিয়ে পড়ুন।",
      "By using HatBodol you accept the terms below. It is a free local board for the students of Mymensingh; deals happen face to face, with no advance payment. Please read carefully.",
    ],
    sections: [
      [
        ["সেবার ধরন", "What the service is"],
        [
          [
            "হাতবদল শুধু ক্রেতা ও বিক্রেতাকে যোগাযোগ করিয়ে দেয়। আমরা বই বা অন্য কোনো জিনিসের মালিক নই, বিক্রেতা নই, আর লেনদেনের কোনো পক্ষ নই। জিনিসের মান, দাম, মালিকানা বা লেনদেনের ফলাফলের দায় আমাদের নয়; লেনদেনের সিদ্ধান্ত ও দায় সম্পূর্ণ আপনার।",
            "HatBodol only connects buyers and sellers. We do not own, sell, or take part in any item or deal. The quality, price, ownership and outcome of a deal are your responsibility, not ours.",
          ],
          [
            "সেবাটি বিনামূল্যে। কোনো কমিশন বা লিস্টিং ফি নেই। সাইট চালু রাখতে চাইলে স্বেচ্ছায় অনুদান দেওয়া যায়, কিন্তু অনুদান দিলে কোনো বাড়তি সুবিধা পাওয়া যায় না।",
            "The service is free. There is no commission or listing fee. You may donate voluntarily to keep the site running, but a donation buys no extra benefit.",
          ],
        ],
      ],
      [
        ["অ্যাকাউন্ট", "Accounts"],
        [
          [
            "লগইন শুধু গুগল অ্যাকাউন্ট দিয়ে। এক ব্যক্তির এক অ্যাকাউন্ট থাকা উচিত। আপনার অ্যাকাউন্ট দিয়ে যা করা হয়, তার দায় আপনার; লগইন তথ্য অন্য কারো সঙ্গে শেয়ার করবেন না। বয়সের কোনো বাধা নেই, তবে ১৮ বছরের কম বয়সীরা লেনদেনের আগে অভিভাবককে জানাবেন।",
            "Login is Google-only. One person should keep one account. You are responsible for everything done with your account, so never share your login. There is no age barrier, but users under 18 should tell a guardian before a deal.",
          ],
          [
            "আপনি চাইলে ফোন নম্বর যোগ করতে পারেন। এক নম্বর শুধু এক অ্যাকাউন্টের সঙ্গে যুক্ত থাকতে পারে। অন্যের নম্বর ব্যবহার করা নিষিদ্ধ; এমনটা হলে রিপোর্ট করা যায়, আর প্রশাসক নম্বরটি খুলে দিতে পারেন।",
            "You may add a phone number. One number can be linked to one account only. Using someone else's number is prohibited; it can be reported, and an admin can unbind the number.",
          ],
        ],
      ],
      [
        ["বিজ্ঞাপন দেওয়ার নিয়ম", "Listing rules"],
        [
          [
            "শুধু নিজের জিনিসের বিজ্ঞাপন দিন। শিরোনাম, দাম, অবস্থা ও বিবরণ সঠিকভাবে লিখুন; ছবি আসল জিনিসেরই হতে হবে। ভুয়া, চোরাই, নকল বা পাইরেটেড বই সম্পূর্ণ নিষিদ্ধ।",
            "List only your own items. Write the title, price, condition and description accurately, and use photos of the actual item. Fake, stolen, counterfeit or pirated books are strictly prohibited.",
          ],
          [
            "বিজ্ঞাপনের বিবরণে ফোন নম্বর, ঠিকানা বা সামাজিক যোগাযোগের আইডি দেওয়া যাবে না। যোগাযোগ হয় শুধু সাইটের প্রস্তাবের মাধ্যমে; প্রস্তাব গ্রহণ করলেই বিক্রেতার নম্বর ক্রেতা দেখতে পান।",
            "Do not put phone numbers, addresses or social media IDs in a listing description. Contact happens only through proposals on the site; the seller's number is shown to the buyer only after a proposal is accepted.",
          ],
          [
            "প্রতিটি বিজ্ঞাপন প্রকাশের আগে প্রশাসক পর্যালোচনা করতে পারেন। নিয়ম না মানলে বিজ্ঞাপন লুকানো, প্রত্যাখ্যান বা মুছে দেওয়া হতে পারে।",
            "Every listing may be reviewed by an admin before it goes live. Listings that break the rules can be hidden, rejected or removed.",
          ],
        ],
      ],
      [
        ["প্রস্তাব ও লেনদেন", "Proposals and deals"],
        [
          [
            "ক্রেতা প্রস্তাব পাঠান: দাম, দেখা করার জায়গা, সময় আর একটি বার্তা। বিক্রেতা একজন ক্রেতাকে সংরক্ষণ (Reserve) করতে পারেন; তখন বিজ্ঞাপনটি ৭২ ঘণ্টার জন্য সার্বজনীন তালিকা থেকে সরে যায়।",
            "A buyer sends a proposal: price, meetup point, time and a message. The seller may reserve the item for one buyer; the listing then leaves the public feed for 72 hours.",
          ],
          [
            "৭২ ঘণ্টায় লেনদেন না হলে বিজ্ঞাপনটি 'বিক্রি হয়েছে বলে ধরা হয়েছে' অবস্থায় যায়। বিক্রেতা চাইলে ৭ দিনের মধ্যে আবার সক্রিয় করতে পারেন। বিক্রি সম্পন্ন হলে বা আগে ছেড়ে দিতে চাইলে বিক্রেতা বা ক্রেতা তা চিহ্নিত করতে পারেন।",
            "If the deal does not happen within 72 hours, the listing moves to an assumed-sold state. The seller can reactivate it within 7 days. Seller or buyer can mark the sale as completed or release it early.",
          ],
          [
            "কোনো অগ্রিম পেমেন্ট নয়: বিকাশ, ব্যাংক বা অন্য কোনো মাধ্যমে আগাম টাকা দেবেন না। জিনিস হাতে দেখে, যাচাই করে, সামনাসামনি নগদে লেনদেন করুন। আগাম টাকা দিয়ে প্রতারিত হলে তার দায় হাতবদলের নয়।",
            "Never pay in advance: do not send money early by bKash, bank or any other channel. Inspect the item in person and pay in cash, face to face. HatBodol is not responsible if you are cheated after paying in advance.",
          ],
        ],
      ],
      [
        ["নিরাপত্তা ও দেখা করা", "Safety and meetups"],
        [
          [
            "জনসমাগমের জায়গায়, দিনের বেলায় দেখা করুন; প্রয়োজনে বন্ধুকে সঙ্গে নিন বা কোথায় যাচ্ছেন জানিয়ে যান। সন্দেহ হলে লেনদেন বাতিল করুন, আর জরুরি প্রয়োজনে ৯৯৯ নম্বরে কল করুন।",
            "Meet in a public place, during the day; bring a friend or tell someone where you are going. Cancel the deal if anything feels wrong, and call 999 in an emergency.",
          ],
          [
            "কোনো বিজ্ঞাপন বা ব্যবহারকারী সন্দেহজনক মনে হলে রিপোর্ট করুন। রিপোর্টে কারণ ও বিবরণ দিন; প্রশাসক যাচাই করে ব্যবস্থা নেন।",
            "If any listing or user looks suspicious, report it with a reason and details; an admin will check and act.",
          ],
        ],
      ],
      [
        ["নিষিদ্ধ কাজ", "Prohibited conduct"],
        [
          [
            "প্রতারণা, হয়রানি, হুমকি, ভুয়া তথ্য, অন্যের ছবি বা তথ্য ব্যবহার, আর সাইটের নিয়ম ফাঁকি দিয়ে বাইরে লেনদেনের চেষ্টা নিষিদ্ধ। মেস সিট বা অন্য মডিউলে বাড়তি নিয়ম (যেমন সিটের ক্ষেত্রে লিঙ্গের তথ্য) থাকলে তা মেনে চলতে হবে।",
            "Fraud, harassment, threats, false information, using someone else's photos or data, and trying to bypass the site's rules are prohibited. Extra rules for other modules (such as gender details for mess seats) must also be followed.",
          ],
        ],
      ],
      [
        ["মডারেশন ও অ্যাকাউন্ট ব্যবস্থা", "Moderation and accounts"],
        [
          [
            "নিয়ম ভঙ্গ করলে প্রশাসক বিজ্ঞাপন লুকাতে বা মুছতে পারেন, প্রস্তাব বাতিল করতে পারেন, ফোন নম্বর খুলে দিতে পারেন, অথবা অ্যাকাউন্ট সাময়িক বা স্থায়ীভাবে বন্ধ করতে পারেন। গুরুতর ক্ষেত্রে কোনো আগাম নোটিশ ছাড়াই ব্যবস্থা নেওয়া হতে পারে।",
            "If the rules are broken, an admin may hide or remove a listing, cancel a proposal, unbind a phone number, or suspend an account temporarily or permanently. Serious cases may be acted on without prior notice.",
          ],
        ],
      ],
      [
        ["অনুদান", "Donations"],
        [
          [
            "অনুদান সম্পূর্ণ স্বেচ্ছামূলক। বিকাশে সেন্ড মানি করে ট্রানজেকশন আইডি (TrxID) জমা দিলে প্রশাসক যাচাই করে তা গণনায় যোগ করেন। অনুদান ফেরতযোগ্য নয়, আর অনুদানের বিনিময়ে কোনো সেবা বা সুবিধা দেওয়া হয় না।",
            "Donations are fully voluntary. Send money by bKash and submit the transaction ID (TrxID); an admin verifies it and adds it to the total. Donations are not refundable and buy no service or benefit.",
          ],
        ],
      ],
      [
        ["দায় সীমা", "Limitation of liability"],
        [
          [
            "হাতবদল সেবাটি যেমন আছে, তেমন দেওয়া হয়। বিজ্ঞাপনের তথ্যের সত্যতা, জিনিসের মান, লেনদেনের নিরাপত্তা বা কোনো ক্ষতির জন্য হাতবদল দায়ী নয়। সেবা যেকোনো সময় সাময়িক বন্ধ বা পরিবর্তন হতে পারে।",
            "HatBodol is provided as is. We are not liable for the truth of listings, the quality of items, the safety of a deal, or any loss arising from it. The service may be paused or changed at any time.",
          ],
        ],
      ],
      [
        ["পরিবর্তন ও যোগাযোগ", "Changes and contact"],
        [
          [
            "এই শর্তাবলি সময় সময় পরিবর্তন হতে পারে; গুরুত্বপূর্ণ পরিবর্তন সাইটে জানানো হবে। প্রশ্ন থাকলে সহায়তা পেজ থেকে জানান।",
            "These terms may change over time; significant changes will be announced on the site. For questions, write through the Support page.",
          ],
        ],
      ],
    ],
  },
};

export default function LegalArticle({ kind }: { kind: Kind }) {
  const x = useT2();
  const lang = useLang();
  const c = CONTENT[kind];

  return (
    <div className="container pt-8 pb-6 md:pt-12 md:pb-10">
      <div className="mx-auto w-[min(760px,100%)]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-accent"
        >
          <Icon n="ArrowLeft" s={16} />
          {x("হোমে ফিরুন", "Back to home")}
        </Link>

        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <h1 className="font-serif font-bold text-[26px] md:text-[32px]">
            {x(c.title[0], c.title[1])}
          </h1>
          <Badge t="mute" icon="FileText">
            {x("হালনাগাদ: ডিসেম্বর ২০২৬", "Updated: December 2026")}
          </Badge>
        </div>

        <p className="text-[15px] text-muted mt-3 leading-relaxed">
          {x(c.intro[0], c.intro[1])}
        </p>

        <div className="mt-6 grid gap-3">
          {c.sections.map(([heading, body], i) => (
            <section
              key={heading[1]}
              className="bg-surface border border-line rounded-lg p-5"
            >
              <div className="flex items-center gap-2 font-semibold">
                <span className="w-6 h-6 rounded-full bg-accent-s text-accent grid place-items-center text-[12px] font-bold shrink-0">
                  {num(i + 1, lang)}
                </span>
                {x(heading[0], heading[1])}
              </div>
              {body.map((p, j) => (
                <p
                  key={j}
                  className="text-[14px] text-muted mt-2 leading-relaxed"
                >
                  {x(p[0], p[1])}
                </p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href={kind === "privacy" ? "/terms" : "/privacy"}
            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
          >
            <Icon n="FileText" s={16} />
            {kind === "privacy"
              ? x("শর্তাবলি দেখুন", "View Terms & Conditions")
              : x("গোপনীয়তা নীতি দেখুন", "View Privacy Policy")}
          </Link>
          <Link
            href="/support"
            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-[6px] border border-line font-semibold text-[14px] hover:bg-surface2"
          >
            <Icon n="CircleHelp" s={16} />
            {x("সহায়তা", "Support")}
          </Link>
        </div>
      </div>
    </div>
  );
}
