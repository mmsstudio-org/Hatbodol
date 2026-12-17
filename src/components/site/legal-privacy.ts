// HatBadal — privacy legal content data.
// Split out of LegalDocument.tsx; pure data.

import type { LegalDoc } from "./legal-types";

export const PRIVACY: LegalDoc = {
  bnTitle: "গোপনীয়তা নীতি",
  enTitle: "Privacy Policy",
  bnIntro:
    "হাতবদল (HatBadal) ছাত্রছাত্রীদের জন্য একটি পিয়ার-টু-পিয়ার বই, টিউটর ও জিনিসপত্রের বোর্ড। এই নীতিতে আমরা কী তথ্য সংগ্রহ করি, কেন করি, কার সঙ্গে শেয়ার করি, কতদিন রাখি এবং আপনি কীভাবে আপনার তথ্য নিয়ন্ত্রণ করতে পারেন, তা পরিষ্কার করে বলা হয়েছে। এই পেজটি লগইন ছাড়াই সবার জন্য খোলা।",
  enIntro:
    "HatBadal (হাতবদল) is a Bangladesh-based peer-to-peer board where students list used books, tutor profiles and other items and arrange deals directly with each other. This policy explains what information we collect, why we collect it, who we share it with, how long we keep it, and how you can control it. This page is public and does not require sign-in.",
  bnSummary: [
    "লগইন শুধু Google দিয়ে। আমরা আপনার Google নাম, ইমেইল ও প্রোফাইল ছবি পাই, পাসওয়ার্ড কখনো দেখি না।",
    "ফোন নম্বর সার্বজনীন লিস্টিংয়ে দেখানো হয় না। প্রস্তাব গৃহীত বা রিজার্ভ হলেই কেবল লেনদেনের অপর পক্ষ যোগাযোগের তথ্য দেখতে পারেন।",
    "আমরা ব্যক্তিগত তথ্য বিক্রি করি না এবং লিস্টিংয়ের জন্য ব্যক্তিগতকরণ চালু করি না।",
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
        "হাতবদল শুধু ক্রেতা ও বিক্রেতাকে যোগাযোগ করিয়ে দেয়। ছাত্রছাত্রীরা নিজের পুরনো বই বা অন্য জিনিসের লিস্টিং দেন, ক্রেতারা প্রস্তাব পাঠান, এবং লেনদেন হয় সামনাসামনি দেখা করে। হাতবদল নিজে বই বা জিনিস কেনে না, বেচে না, মালিকও নয়, এবং কোনো লেনদেনের পক্ষও নয়।",
        "এই নীতি হাতবদল ওয়েবসাইট ও এর ভেতরের সেবাগুলোর ক্ষেত্রে প্রযোজ্য। আপনি যখন কোনো বাইরের সেবায় যান, যেমন Google, YouTube, Telegram বা Google Drive, তখন সেই সেবার নিজস্ব গোপনীয়তা নীতি প্রযোজ্য হয়।",
      ],
      en: [
        "HatBadal only connects buyers and sellers. Students list their own used books or other items, buyers send proposals, and the deal itself happens face to face. HatBadal does not buy or sell items, does not own them, and is not a party to any deal.",
        "This policy applies to the HatBadal website and the services inside it. When you move to an outside service, such as Google, YouTube, Telegram or Google Drive, that service's own privacy policy applies.",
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
          "আপনি নিজে কোনো লিস্টিংয়ে Google Drive ছবির লিংক দিলে ছবিটি Drive থেকেই দেখানো হয়। সেটি আপনার দেওয়া লিংক, আপনার Drive অ্যাকাউন্টে আমাদের প্রবেশাধিকার নয়।",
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
          "লিস্টিংয়ের তথ্য: বিভাগ ও ক্যাটাগরি, শিরোনাম, লেখক বা জিনিসের বিবরণ, দাম, অবস্থা, এলাকা, বিবরণ, আপলোড করা ছবি, Google Drive ছবির লিংক এবং YouTube ভিডিও লিংক, যদি আপনি দেন। মেস সিটের মতো কিছু বিভাগে বাড়তি ক্ষেত্র থাকতে পারে, যেমন সিটের ক্ষেত্রে লিঙ্গের তথ্য।",
          "প্রস্তাবের তথ্য: প্রস্তাবিত দাম, দেখা করার জায়গা, পছন্দের সময়, বার্তা এবং যোগাযোগের তথ্য, যদি আপনি প্রস্তাবে দেন।",
          "রিপোর্টের তথ্য: রিপোর্টের কারণ ও বিবরণ, এবং কোন লিস্টিং বা ব্যবহারকারী সম্পর্কে রিপোর্ট করা হয়েছে।",
          "আপনার কার্যকলাপ: পছন্দের তালিকা, ব্লক, অপেক্ষার তালিকা, বিজ্ঞপ্তি এবং লেনদেনের অগ্রগতির রেকর্ড।",
          "অনুদানের তথ্য: আপনি স্বেচ্ছায় অনুদান দিলে ট্রানজেকশন আইডি (TrxID), পাঠানো টাকার পরিমাণ এবং নাম প্রকাশে আপনার সম্মতি আছে কিনা।",
        ],
      ],
      en: [
        "We store what you provide while using the service. This can include:",
        [
          "Profile information: your area, language and theme preferences, notification preferences, and your phone number if you add one.",
          "Listing information: section and category, title, author or item details, price, condition, area, description, uploaded photos, Google Drive photo links and a YouTube video link if you add one. Some sections have extra fields, such as gender details for mess seats.",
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
        "ফোন নম্বর যোগ করা আপনার ইচ্ছার ওপর নির্ভর করে, তবে অ্যাডমিনের সেটিংস অনুযায়ী কোনো কোনো ক্ষেত্রে যাচাই করা ফোন নম্বর প্রয়োজন হতে পারে। একটি ফোন নম্বর শুধু একটি অ্যাকাউন্টের সঙ্গে যুক্ত থাকতে পারে।",
        "যাচাই চালু থাকলে এবং SMS সেবা কনফিগার করা থাকলে, আমরা SMS গেটওয়ের মাধ্যমে একবার ব্যবহারযোগ্য কোড (OTP) পাঠাতে পারি। SMS সেবা না থাকলে অ্যাডমিন হাতে যাচাই করে নম্বরটি যাচাই করা হিসেবে চিহ্নিত করতে পারেন। অন্যের নম্বর ব্যবহারের অভিযোগ এলে রিপোর্টের ভিত্তিতে অ্যাডমিন নম্বরটি অ্যাকাউন্ট থেকে খুলে দিতে পারেন।",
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
          "সার্ভার ও নিরাপত্তা লগ: কোন পেজ বা কাজ কখন হয়েছে, তার সাধারণ রেকর্ড এবং অ্যাডমিন সংক্রান্ত কাজের অডিট লগ।",
          "পুশ বিজ্ঞপ্তি: আপনি অনুমতি দিলে Firebase Cloud Messaging পুশ টোকেন, তার সঙ্গে ব্রাউজার বা ডিভাইসের সাধারণ তথ্য (user agent ও platform) এবং শেষ কখন দেখা গেছে, সেই সময়।",
          "Firebase Analytics, চালু থাকলে: পেজ ও বিভাগ দেখা, পোস্ট, প্রস্তাব, বিক্রি এবং যাচাই হওয়া অনুদানের পরিমাণের মতো ঘটনা, ডিভাইস ও ব্রাউজারের সাধারণ তথ্য এবং আনুমানিক এলাকা। আপনার নাম, ইমেইল, ফোন নম্বর, ঠিকানা বা TrxID Analytics-এ পাঠানো হয় না।",
          "Firebase Performance Monitoring, চালু থাকলে: পেজ লোড ও নেটওয়ার্কের সময় এবং পোস্ট বা প্রস্তাবের মতো কাজের পারফরম্যান্স ট্রেস।",
          "Firebase Remote Config: রক্ষণাবেক্ষণ মোডের মতো সাইট কনফিগারেশন পড়ার জন্য Firebase প্রয়োজনীয় অ্যাপ বা ডিভাইস শনাক্তকারী প্রক্রিয়া করতে পারে।",
        ],
      ],
      en: [
        "Some information is created automatically for security, troubleshooting and understanding the service:",
        [
          "Server and security logs: basic records of which pages or actions happened and when, plus audit logs of admin actions.",
          "Push notifications: if you allow them, a Firebase Cloud Messaging push token together with general browser or device information (user agent and platform) and when it was last seen.",
          "Firebase Analytics, when enabled: events such as page and section views, posts, proposals, sales and verified donation amounts, together with general device and browser information and approximate location. Your name, email, phone number, address and TrxID are never sent to Analytics.",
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
          "লিস্টিং দেখানো, প্রস্তাব পৌঁছে দেওয়া এবং লেনদেনের অগ্রগতি জানানো।",
          "লিস্টিং পর্যালোচনা, রিপোর্ট যাচাই, প্রতারণা ও নিয়ম ভঙ্গের বিরুদ্ধে ব্যবস্থা নেওয়া।",
          "সাইটে ও পুশের মাধ্যমে বিজ্ঞপ্তি পাঠানো, আপনার বিজ্ঞপ্তির পছন্দ অনুযায়ী।",
          "স্বেচ্ছামূলক অনুদান যাচাই করা এবং হিসাব রাখা।",
          "সাইট কতটা ব্যবহৃত হচ্ছে ও কোথায় ধীরগতি আছে, তা বুঝে সেবা উন্নত করা।",
          "আইনগত বাধ্যবাধকতা পূরণ করা এবং অধিকার ও নিরাপত্তা রক্ষা করা।",
        ],
        "লিস্টিংয়ের জন্য আপনার তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি করা হয় না এবং লিস্টিং ব্যক্তিগতকরণ চালু করা হয় না।",
      ],
      en: [
        "Your information is used only to run, protect and improve HatBadal:",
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
        "প্রকাশিত লিস্টিংয়ের শিরোনাম, বিবরণ, দাম, ছবি, এলাকা ও ভিডিও লিংক সার্বজনীনভাবে দেখা যায়। বিক্রেতার নাম ও প্রোফাইল ছবি লিস্টিংয়ের সঙ্গে দেখা যেতে পারে। লিস্টিংয়ের বিবরণে ফোন নম্বর, ঠিকানা বা সামাজিক যোগাযোগের আইডি দেওয়া নিষিদ্ধ।",
        "আপনার ইমেইল ও ফোন নম্বর সার্বজনীন লিস্টিংয়ে দেখানো হয় না। যোগাযোগের তথ্য শেয়ার হয় শুধু প্রস্তাব গৃহীত বা রিজার্ভ হওয়ার পর, লেনদেনের অপর পক্ষের সঙ্গে। বিক্রেতা গ্রহণের সময় ফোন নম্বর শেয়ার করার অপশন বন্ধ রাখলে ক্রেতা বিক্রেতার নম্বর দেখতে পাবেন না। ক্রেতার দেওয়া যোগাযোগের তথ্য বা অ্যাকাউন্টের ফোন নম্বর বিক্রেতা দেখতে পান প্রস্তাব গৃহীত বা রিজার্ভ হওয়ার পরেই। রিপোর্ট প্রকাশ করা হয় না, তা শুধু অ্যাডমিনরা দেখেন।",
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
          "হোস্টিং ও ডাটাবেস সেবাদাতা: ওয়েবসাইট, অ্যাকাউন্ট, লিস্টিং, প্রস্তাব ও অন্যান্য রেকর্ড সংরক্ষণের জন্য।",
          "স্টোরেজ সেবাদাতা: আপলোড করা ছবি ও ফাইল অ্যাডমিনের কনফিগার করা S3-সামঞ্জস্যপূর্ণ স্টোরেজে রাখা হয়।",
          "Telegram: নতুন লিস্টিং অ্যাডমিনের পর্যালোচনার জন্য একটি অ্যাডমিন সংক্রান্ত Telegram চ্যাটে পাঠানো হতে পারে, যেখানে লিস্টিংয়ের বিবরণ ও বিক্রেতার নাম থাকতে পারে। অ্যাডমিন চালু করলে অনুমোদিত লিস্টিং একটি সার্বজনীন Telegram চ্যানেলেও যেতে পারে, সেখানে শুধু সার্বজনীন তথ্য থাকে, বিক্রেতার ফোন নম্বর বা সঠিক ঠিকানা থাকে না।",
          "SMS গেটওয়ে, কনফিগার করা থাকলে: ফোন যাচাইয়ের OTP পাঠানোর জন্য আপনার ফোন নম্বর ও কোড।",
          "পেমেন্ট যাচাই সেবা, চালু থাকলে: অনুদান যাচাইয়ের জন্য সার্ভার থেকে TrxID ও টাকার পরিমাণ পাঠানো হয়। আপনি নাম প্রকাশে সম্মতি দিলে নামের নোটও যেতে পারে। অনুদানের পরিমাণ শুধু অ্যাডমিন দেখতে পান, সার্বজনীন দাতা তালিকায় তা দেখানো হয় না।",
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
          "নির্ধারিত সময় ধরে দেখা না যাওয়া পুশ টোকেন মুছে ফেলা হয়। বর্তমান ডিফল্ট হলো ৯০ দিন, অ্যাডমিন এই সময় বদলাতে পারেন।",
          "বিক্রি হয়ে যাওয়া বা বিক্রি হয়েছে বলে ধরা লিস্টিংয়ের আপলোড করা ছবি নির্ধারিত সময় পর স্টোরেজ থেকে মুছে ফেলা হয়। বর্তমান ডিফল্ট হলো ৩০ দিন, অ্যাডমিন এই সময় বদলাতে পারেন। লিস্টিংয়ের রেকর্ড ও ইতিহাস থাকতে পারে। Google Drive ছবির ক্ষেত্রে শুধু আমাদের রেকর্ডটি সরে, আপনার Drive ফাইল আমরা মুছি না।",
          "আপনার ব্যক্তিগত নোটিফিকেশন নির্ধারিত সময় পর মুছে ফেলা হয়, পড়া হোক বা অপঠিত। বর্তমান ডিফল্ট হলো ৯০ দিন, অ্যাডমিন এই সময় বদলাতে পারেন। সিস্টেম নোটিশ নিজে নিজে মোছা হয় না, মেয়াদ শেষ হলে শুধু আপনার কাছ থেকে লুকিয়ে থাকে।",
          "আপনি প্রোফাইল সেটিংস থেকে অ্যাকাউন্ট মুছে ফেলতে পারেন। তাতে আপনার প্রোফাইল, লিস্টিং, প্রস্তাব, রিপোর্ট, বিজ্ঞপ্তি, পুশ টোকেন, সেশন ও ফোন যাচাইয়ের রেকর্ড মুছে যায়। অনুদানের রেকর্ড, অডিট লগ ও সাইট সেটিংসের রেকর্ডে আপনার ব্যবহারকারী রেফারেন্স সরিয়ে রেকর্ডটি নিরাপত্তা, হিসাব ও আইনগত কারণে রাখা হতে পারে।",
        ],
      ],
      en: [
        "Your information stays while your account is active. Some data is cleaned up regularly:",
        [
          "Push tokens that have not been seen for the configured period are deleted. The current default is 90 days, and the admin can change this period.",
          "Uploaded images of sold or assumed-sold listings are deleted from storage after the configured period. The current default is 30 days, and the admin can change this period. The listing record and history may remain. For Google Drive photos only our record is removed; we do not delete your Drive file.",
          "Your personal notifications are deleted after the configured period, whether read or unread. The current default is 90 days, and the admin can change this period. System notices are not auto-deleted; when they expire they are only hidden from you.",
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
          "নিজের প্রোফাইল, লিস্টিং, প্রস্তাব ও বিজ্ঞপ্তি দেখতে পারেন।",
          "এলাকা, ফোন নম্বর, ভাষা, থিম ও বিজ্ঞপ্তির পছন্দ হালনাগাদ করতে পারেন। Google নাম, ইমেইল বা ছবি বদলাতে হলে তা আপনার Google অ্যাকাউন্ট থেকে বদলাতে হবে।",
          "নিজের লিস্টিং সম্পাদনা বা মুছে ফেলতে পারেন এবং পুশ বিজ্ঞপ্তির অনুমতি বন্ধ করতে পারেন।",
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
        "লগইন শুধু Google দিয়ে হয় বলে আমরা কোনো পাসওয়ার্ড সংরক্ষণ করি না। সাইট সেটিংসের গোপন চাবি এনক্রিপ্ট করে রাখা হয়, অ্যাডমিন সংক্রান্ত প্রবেশাধিকার ভূমিকা অনুযায়ী সীমিত থাকে, এবং অ্যাডমিনদের জন্য বাড়তি যাচাই ব্যবস্থা থাকে।",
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
        "HatBadal does not verify age or identity documents, so college students can buy and sell books here. Google's own age rules and terms apply to the use of a Google account.",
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
        "গোপনীয়তা নিয়ে প্রশ্ন, সংশোধন বা মোছার অনুরোধ, অথবা কোনো অভিযোগ থাকলে সহায়তা পেজের মাধ্যমে জানান। এই পেজে বা সাইটের ফুটারে যোগাযোগের ইমেইল দেখানো থাকলে সেই ইমেইলেও লিখতে পারেন। সাইটের ভেতরে রিপোর্ট করলে তা শুধু অ্যাডমিনরা দেখেন।",
      ],
      en: [
        "For privacy questions, correction or deletion requests, or complaints, contact us through the Support page. If a contact email is shown on this page or in the site footer, you may also write to that email. Reports made inside the site are seen by admins only.",
      ],
    },
  ],
};
