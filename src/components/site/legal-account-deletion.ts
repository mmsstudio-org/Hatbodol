// HatBodol — account deletion page content data. Pure data, in the
// same shape as the Privacy and Terms documents, so the shared
// LegalDocument renders it with one language at a time plus a BN/EN
// switch and the site container width. The waiting-period number is
// not here: it comes from Site Settings and is rendered separately.

import type { LegalDoc } from "./legal-types";

export const ACCOUNT_DELETION: LegalDoc = {
  bnTitle: "অ্যাকাউন্ট ডিলিট",
  enTitle: "Delete your account",
  bnIntro:
    "এই পেজে বলা আছে কীভাবে হাতবদলের অ্যাকাউন্ট ডিলিট করবেন, কী কী মুছে যাবে, আর ভুল হলে কীভাবে আবার ফিরিয়ে আনবেন। এই পেজটি লগইন ছাড়াই পড়া যায়।",
  enIntro:
    "This page explains how to delete your HatBodol account, what gets removed, and how to restore it if you change your mind. You can read this page without signing in.",
  bnSummary: [
    "নিজেই ডিলিট করা যায়, প্রোফাইলের Danger zone থেকে।",
    "প্রোফাইল, লিস্টিং, প্রস্তাব ও নোটিফিকেশন মুছে যায়।",
    "অপেক্ষার সময়ের মধ্যে আবার লগইন করলে অ্যাকাউন্ট ফিরে আসে।",
    "লগইন করতে না পারলে সাপোর্ট ইমেইলে যোগাযোগ করুন।",
  ],
  enSummary: [
    "You can delete the account yourself, from the Danger zone in your profile.",
    "Your profile, listings, proposals and notifications are removed.",
    "Signing in again during the waiting period restores the account.",
    "If you cannot sign in, contact the support email.",
  ],
  sections: [
    {
      id: "how-to-delete",
      bnHeading: "কীভাবে ডিলিট করবেন",
      enHeading: "How to delete your account",
      bn: [
        "ডিলিট করা সম্পূর্ণ নিজে করা যায়, কোনো অ্যাডমিনকে মেসেজ দিতে হয় না। ধাপগুলো এই:",
        [
          "Google দিয়ে লগইন করুন।",
          "উপরের মেনু থেকে Profile খুলুন।",
          "প্রোফাইলের একেবারে নিচে Danger zone অংশে যান।",
          "অ্যাকাউন্ট মুছুন বাটনে চাপ দিন।",
          "নিশ্চিত করতে ঘরে DELETE লিখে দিন।",
        ],
      ],
      en: [
        "You can delete the account yourself, with no need to message an admin. The steps are:",
        [
          "Sign in with Google.",
          "Open Profile from the top menu.",
          "Go to the Danger zone at the very bottom of your profile.",
          "Press the Delete account button.",
          "Type DELETE in the box to confirm.",
        ],
      ],
    },
    {
      id: "what-gets-deleted",
      bnHeading: "কী মুছে যাবে",
      enHeading: "What gets deleted",
      bn: [
        "ডিলিট সম্পন্ন হলে নিচের সবকিছু স্থায়ীভাবে মুছে যায়:",
        [
          "আপনার প্রোফাইল, অর্থাৎ নাম, ছবি, ফোন নম্বর ও পছন্দ।",
          "আপনার সব লিস্টিং।",
          "আপনার সব প্রস্তাব।",
          "আপনার সব নোটিফিকেশন।",
        ],
        "কিছু রেকর্ড, যেমন অডিট লগ ও যাচাই হওয়া অনুদানের হিসাব, আইন ও নিরাপত্তার জন্য রাখা হয়, তবে সেগুলো আপনার নামের সঙ্গে যুক্ত থাকে না।",
      ],
      en: [
        "When deletion completes, everything below is permanently removed:",
        [
          "Your profile, meaning your name, photo, phone number and preferences.",
          "All your listings.",
          "All your proposals.",
          "All your notifications.",
        ],
        "Some records, such as audit logs and verified donation totals, are kept for legal and safety reasons, but they are not linked to your name.",
      ],
    },
    {
      id: "cannot-log-in",
      bnHeading: "লগইন করতে না পারলে",
      enHeading: "If you cannot sign in",
      bn: [
        "লগইন করতে না পারলে আপনি নিজে ডিলিট করতে পারবেন না। সেক্ষেত্রে এই পেজের নিচে দেওয়া সাপোর্ট ইমেইলে যোগাযোগ করুন, অথবা সহায়তা পেজের মাধ্যমে জানান, আমরা যাচাই করে ব্যবস্থা নেব।",
      ],
      en: [
        "If you cannot sign in, you cannot delete the account yourself. In that case, write to the support email shown at the bottom of this page, or contact us through the Support page, and we will verify and help.",
      ],
    },
  ],
};
