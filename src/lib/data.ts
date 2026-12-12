import type { Listing } from "@/components/ui";
import type { Bi } from "@/lib/i18n";

export const CATEGORIES: { key: string; label: Bi }[] = [
  { key: "all", label: ["সব", "All"] },
  { key: "ssc", label: ["এসএসসি", "SSC"] },
  { key: "hsc", label: ["HSC", "HSC"] },
  { key: "admission", label: ["ভর্তি পরীক্ষা", "Admission"] },
  { key: "university", label: ["বিশ্ববিদ্যালয়", "University"] },
  { key: "bcs", label: ["বিসিএস ও জব প্রস্তুতি", "BCS & Job Prep"] },
  { key: "fiction", label: ["গল্প-উপন্যাস", "Fiction"] },
];

export const AREAS: Bi[] = [
  ["কাচিঝুলি", "Kachijhuli"],
  ["গাঙ্গিনারপাড়", "Ganginarpar"],
  ["চরপাড়া", "Charpara"],
  ["টাউন হল", "Town Hall"],
  ["মাসকান্দা", "Maskanda"],
  ["বাউ ক্যাম্পাস", "BAU Campus"],
  ["মেডিকেল কলেজ", "Medical College"],
];

export const LISTINGS: Listing[] = [
  {
    id: "hsc-physics-1",
    t: "HSC পদার্থবিজ্ঞান ১ম পত্র",
    a: "ড. শাহজাহান তপন",
    cat: ["HSC", "HSC"],
    c: "good",
    p: 350,
    o: 850,
    area: ["কাচিঝুলি", "Kachijhuli"],
    ago: ["২ ঘণ্টা আগে", "2 hours ago"],
    i: 0,
    status: "active",
    edition: ["২০২২, ১ম", "2022, 1st"],
    desc: [
      "কোনো পাতা ছেঁড়া নেই। শুধু কয়েকটি পাতায় পেন্সিলের দাগ আছে। সব অধ্যায় অক্ষত।",
      "No torn pages. A few pencil marks. All chapters are intact.",
    ],
    sellerName: ["তানজিলা", "Tanzila"],
    sellerDeals: 12,
    sellerPhoneVerified: true,
  },
  {
    id: "class-9-math",
    t: "ক্লাস ৯-১০ গণিত গাইড",
    a: "গোলাম হোসেন",
    cat: ["এসএসসি", "SSC"],
    c: "new",
    p: 120,
    area: ["গাঙ্গিনারপাড়", "Ganginarpar"],
    ago: ["৫ ঘণ্টা আগে", "5 hours ago"],
    i: 1,
    status: "active",
    edition: ["২০২৩", "2023"],
    desc: [
      "একদম নতুনের মতো। কোনো দাগ বা ভাঁজ নেই।",
      "Like new. No marks or folds.",
    ],
    sellerName: ["সাকিব", "Sakib"],
    sellerDeals: 4,
    sellerPhoneVerified: true,
  },
  {
    id: "admission-mcq",
    t: "ভর্তি পরীক্ষা MCQ ব্যাংক",
    a: "ইঞ্জি. রাশেদুল",
    cat: ["ভর্তি পরীক্ষা", "Admission"],
    c: "fair",
    p: 650,
    area: ["বাউ ক্যাম্পাস", "BAU Campus"],
    ago: ["১ দিন আগে", "1 day ago"],
    i: 2,
    status: "reserved",
    edition: ["২০২১", "2021"],
    desc: [
      "প্রশ্নব্যাংকের কিছু পাতায় দাগ আছে। উত্তরপত্র আলাদা খাতায় আছে।",
      "Some pages are marked. Answers are written in a separate notebook.",
    ],
    sellerName: ["রাশেদুল", "Rashedul"],
    sellerDeals: 8,
    sellerPhoneVerified: true,
  },
  {
    id: "bcs-preli",
    t: "বিসিএস প্রিলি সাজেশন",
    a: "মাহবুব আলম",
    cat: ["বিসিএস ও জব প্রস্তুতি", "BCS & Job Prep"],
    c: "good",
    p: 350,
    o: 850,
    area: ["টাউন হল", "Town Hall"],
    ago: ["১ দিন আগে", "1 day ago"],
    i: 3,
    status: "active",
    edition: ["২০২৪", "2024"],
    desc: [
      "সাজেশন বইটি ভালো অবস্থায় আছে। হাইলাইট করা অংশ কম।",
      "The suggestion book is in good shape with few highlights.",
    ],
    sellerName: ["মাহবুব", "Mahbub"],
    sellerDeals: 6,
    sellerPhoneVerified: true,
  },
  {
    id: "misir-ali",
    t: "মিসির আলি সমগ্র",
    a: "হুমায়ূন আহমেদ",
    cat: ["গল্প-উপন্যাস", "Fiction"],
    c: "good",
    p: 650,
    area: ["মাসকান্দা", "Maskanda"],
    ago: ["২ দিন আগে", "2 days ago"],
    i: 4,
    status: "sold",
    edition: ["২০১৯", "2019"],
    desc: [
      "সব গল্প এক মলাটে। বইটি বিক্রি হয়ে গেছে।",
      "All stories in one volume. This book has been sold.",
    ],
    sellerName: ["মিম", "Mim"],
    sellerDeals: 9,
    sellerPhoneVerified: true,
  },
  {
    id: "hsc-chemistry-2",
    t: "HSC রসায়ন ২য় পত্র",
    a: "ড. হাসান মাহমুদ",
    cat: ["HSC", "HSC"],
    c: "good",
    p: 280,
    o: 520,
    area: ["কাচিঝুলি", "Kachijhuli"],
    ago: ["৩ ঘণ্টা আগে", "3 hours ago"],
    i: 2,
    status: "active",
    edition: ["২০২২", "2022"],
    desc: [
      "বইটি পরিষ্কার। গুরুত্বপূর্ণ অংশগুলো রঙিন কলমে দাগানো।",
      "Clean copy. Important parts marked with coloured pen.",
    ],
    sellerName: ["তানজিলা", "Tanzila"],
    sellerDeals: 12,
    sellerPhoneVerified: true,
  },
  {
    id: "english-grammar",
    t: "ইংরেজি গ্রামার ও কম্পোজিশন",
    a: "এম. এ. মান্নান",
    cat: ["এসএসসি", "SSC"],
    c: "fair",
    p: 150,
    area: ["চরপাড়া", "Charpara"],
    ago: ["৬ ঘণ্টা আগে", "6 hours ago"],
    i: 1,
    status: "active",
    edition: ["২০২০", "2020"],
    desc: [
      "পুরনো সংস্করণ, তবে সব ব্যাকরণ অংশ পড়ার উপযোগী।",
      "An older edition, but all grammar sections are readable.",
    ],
    sellerName: ["সাকিব", "Sakib"],
    sellerDeals: 4,
    sellerPhoneVerified: true,
  },
  {
    id: "university-guide",
    t: "বিশ্ববিদ্যালয় ভর্তি গাইড",
    a: "কামরুল হাসান",
    cat: ["বিশ্ববিদ্যালয়", "University"],
    c: "new",
    p: 500,
    area: ["বাউ ক্যাম্পাস", "BAU Campus"],
    ago: ["৮ ঘণ্টা আগে", "8 hours ago"],
    i: 3,
    status: "active",
    edition: ["২০২৪", "2024"],
    desc: [
      "নতুন বই, একবারও পড়া হয়নি। সব ইউনিটের প্রশ্ন আছে।",
      "Brand new, never read. Includes questions from all units.",
    ],
    sellerName: ["রাফি", "Rafi"],
    sellerDeals: 7,
    sellerPhoneVerified: true,
  },
  {
    id: "bangla-grammar",
    t: "বাংলা ব্যাকরণ",
    a: "ড. মাহবুবুল হক",
    cat: ["বিসিএস ও জব প্রস্তুতি", "BCS & Job Prep"],
    c: "good",
    p: 200,
    area: ["টাউন হল", "Town Hall"],
    ago: ["১ দিন আগে", "1 day ago"],
    i: 4,
    status: "active",
    edition: ["২০২১", "2021"],
    desc: [
      "প্রতিযোগিতামূলক পরীক্ষার জন্য উপযোগী। কয়েকটি পাতায় দাগ।",
      "Good for competitive exams. A few marked pages.",
    ],
    sellerName: ["মাহবুব", "Mahbub"],
    sellerDeals: 6,
    sellerPhoneVerified: true,
  },
  {
    id: "humayun-somogro",
    t: "হুমায়ূন আহমেদ সমগ্র",
    a: "হুমায়ূন আহমেদ",
    cat: ["গল্প-উপন্যাস", "Fiction"],
    c: "good",
    p: 800,
    o: 1400,
    area: ["মাসকান্দা", "Maskanda"],
    ago: ["২ দিন আগে", "2 days ago"],
    i: 0,
    status: "active",
    edition: ["২০১৮", "2018"],
    desc: [
      "পাঁচটি উপন্যাসের সংকলন। বইয়ের অবস্থা ভালো।",
      "A collection of five novels. Good condition.",
    ],
    sellerName: ["মিম", "Mim"],
    sellerDeals: 9,
    sellerPhoneVerified: true,
  },
];

export const getListing = (id: string) => LISTINGS.find((l) => l.id === id);

/* ---------------------------------------------------------------------------
 * Site / company information used by the public landing page.
 * Kept as bilingual tuples (Bi) so the same copy works in BN / EN.
 * ------------------------------------------------------------------------- */

export const COMPANY = {
  name: ["হাতবদল", "HatBodol"] as Bi,
  tagline: [
    "ময়মনসিংহের ছাত্রছাত্রীদের স্থানীয় বই কেনাবেচার বোর্ড",
    "A local book exchange board for the students of Mymensingh",
  ] as Bi,
  city: ["ময়মনসিংহ", "Mymensingh"] as Bi,
  about: [
    "হাতবদল ময়মনসিংহের ছাত্রছাত্রীদের জন্য একটি অলাভজনক, স্থানীয় বই কেনাবেচার বোর্ড। SSC, HSC, ভর্তি পরীক্ষা, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির পুরনো বই একই হাত থেকে আরেক হাতে পৌঁছাতে সাহায্য করাই আমাদের লক্ষ্য। কোনো লেনদেনে অগ্রিম টাকা লাগে না — সামনে দেখে, নগদে দেওয়া হয়।",
    "HatBodol is a non-profit, local book exchange board for the students of Mymensingh. Our goal is to help used SSC, HSC, admission, university and job-prep books move from one hand to another. No advance payment is ever required — you inspect the book in person and pay cash.",
  ] as Bi,
  mission: [
    "প্রতিটি বই যেন কম দামে আরেকজনের কাজে লাগে, এবং জালিয়াতি ছাড়া নিরাপদে হাতবদল হয়।",
    "So that every book is affordable and changes hands safely, without fraud.",
  ] as Bi,
  email: "hello@hatbodol.app",
  areas: AREAS,
} as const;

/** High-level numbers shown on the landing page (mock/current). */
export const SITE_STATS: { label: Bi; value: number; suffix?: Bi }[] = [
  { label: ["সক্রিয় বিজ্ঞাপন", "Active listings"], value: 248 },
  { label: ["শিক্ষার্থী", "Students"], value: 1284 },
  { label: ["এলাকা", "Areas"], value: 7 },
  { label: ["নিশ্চিত লেনদেন", "Confirmed deals"], value: 96 },
];

/* ---------------------------------------------------------------------------
 * Brand new books — a future module. Admin can prepare inventory and
 * section-wise categories now, while the storefront shows "coming soon".
 * ------------------------------------------------------------------------- */

export const NEW_BOOK_SECTIONS: { key: string; label: Bi; icon: string }[] = [
  { key: "ssc", label: ["এসএসসি", "SSC"], icon: "BookOpen" },
  { key: "hsc", label: ["এইচএসসি", "HSC"], icon: "BookMarked" },
  { key: "admission", label: ["ভর্তি পরীক্ষা", "Admission"], icon: "Target" },
  { key: "university", label: ["বিশ্ববিদ্যালয়", "University"], icon: "University" },
  { key: "bcs", label: ["বিসিএস ও জব প্রস্তুতি", "BCS & Job Prep"], icon: "Award" },
  { key: "fiction", label: ["গল্প-উপন্যাস ও শিশুতোষ", "Fiction & Children"], icon: "Library" },
];

export interface NewBook {
  id: string;
  t: string;
  a: string;
  publisher: string;
  section: string;
  price: number;
  mrp: number;
  stock: number;
  i: number;
  status: "in-stock" | "low" | "out";
}

export const NEW_BOOKS: NewBook[] = [
  {
    id: "nb-hsc-physics",
    t: "HSC পদার্থবিজ্ঞান ১ম পত্র (নতুন)",
    a: "ড. শাহজাহান তপন",
    publisher: "হাসান বুক হাউস",
    section: "hsc",
    price: 420,
    mrp: 520,
    stock: 24,
    i: 0,
    status: "in-stock",
  },
  {
    id: "nb-hsc-chemistry",
    t: "HSC রসায়ন ২য় পত্র (নতুন)",
    a: "ড. হাসান মাহমুদ",
    publisher: "অক্ষরপত্র",
    section: "hsc",
    price: 380,
    mrp: 470,
    stock: 18,
    i: 2,
    status: "in-stock",
  },
  {
    id: "nb-admission-mcq",
    t: "ভর্তি পরীক্ষা MCQ ব্যাংক (নতুন সংস্করণ)",
    a: "ইঞ্জি. রাশেদুল",
    publisher: "পাঞ্জেরী",
    section: "admission",
    price: 690,
    mrp: 850,
    stock: 7,
    i: 3,
    status: "low",
  },
  {
    id: "nb-university-guide",
    t: "বিশ্ববিদ্যালয় ভর্তি গাইড (নতুন)",
    a: "কামরুল হাসান",
    publisher: "লেকচার",
    section: "university",
    price: 540,
    mrp: 650,
    stock: 12,
    i: 1,
    status: "in-stock",
  },
  {
    id: "nb-bcs-preli",
    t: "বিসিএস প্রিলি সাজেশন (নতুন)",
    a: "মাহবুব আলম",
    publisher: "জয়কলি",
    section: "bcs",
    price: 480,
    mrp: 600,
    stock: 0,
    i: 4,
    status: "out",
  },
  {
    id: "nb-ssc-math",
    t: "ক্লাস ৯-১০ গণিত (নতুন)",
    a: "গোলাম হোসেন",
    publisher: "নিউ এজ",
    section: "ssc",
    price: 260,
    mrp: 320,
    stock: 30,
    i: 1,
    status: "in-stock",
  },
];

export interface Proposal {
  id: string;
  listingId: string;
  buyer: Bi;
  offer: number;
  place: Bi;
  time: Bi;
  note: Bi;
  status: "pending" | "accepted" | "reserved" | "past";
}

export const PROPOSALS: Proposal[] = [
  {
    id: "p1",
    listingId: "admission-mcq",
    buyer: ["তানজিলা", "Tanzila"],
    offer: 600,
    place: ["লাইব্রেরি", "Library"],
    time: ["কাল বিকাল ৪টা", "Tomorrow 4pm"],
    note: [
      "বইটা এখনো আছে? কাল লাইব্রেরিতে আসতে পারব।",
      "Is the book still there? I can come to the Library tomorrow.",
    ],
    status: "accepted",
  },
  {
    id: "p2",
    listingId: "hsc-physics-1",
    buyer: ["রাফি", "Rafi"],
    offer: 300,
    place: ["লাইব্রেরি", "Library"],
    time: ["আজ সন্ধ্যা ৬টা", "Today 6pm"],
    note: ["দাম একটু কমানো যাবে?", "Can the price be lowered?"],
    status: "pending",
  },
  {
    id: "p3",
    listingId: "bcs-preli",
    buyer: ["সাকিব", "Sakib"],
    offer: 320,
    place: ["টাউন হল", "Town Hall"],
    time: ["কাল সকাল ১০টা", "Tomorrow 10am"],
    note: ["বইটা নিতে চাই।", "I would like to take the book."],
    status: "pending",
  },
  {
    id: "p4",
    listingId: "misir-ali",
    buyer: ["মিম", "Mim"],
    offer: 600,
    place: ["ক্যাম্পাস গেট", "Campus Gate"],
    time: ["গতকাল", "Yesterday"],
    note: ["ধন্যবাদ, বইটি পেয়েছি।", "Thanks, I received the book."],
    status: "past",
  },
];

export interface Notification {
  id: string;
  icon: string;
  title: Bi;
  time: Bi;
  unread: boolean;
}

export const NOTIFICATIONS: Notification[] = [
  {
    id: "n1",
    icon: "Inbox",
    title: ["নতুন প্রস্তাব: রাফি, ৳৩০০", "New proposal: Rafi, ৳300"],
    time: ["৫ মিনিট আগে", "5 minutes ago"],
    unread: true,
  },
  {
    id: "n2",
    icon: "CircleCheck",
    title: ["আপনার প্রস্তাব গৃহীত হয়েছে", "Your proposal was accepted"],
    time: ["১ ঘণ্টা আগে", "1 hour ago"],
    unread: true,
  },
  {
    id: "n3",
    icon: "Lock",
    title: ["মিমের জন্য রিজার্ভ হয়েছে", "Reserved for Mim"],
    time: ["৩ ঘণ্টা আগে", "3 hours ago"],
    unread: false,
  },
  {
    id: "n4",
    icon: "Timer",
    title: ["৬ ঘণ্টা পর রিজার্ভ শেষ হবে", "Reservation ends in 6 hours"],
    time: ["১ দিন আগে", "1 day ago"],
    unread: false,
  },
  {
    id: "n5",
    icon: "CalendarX",
    title: ["বিজ্ঞাপনের মেয়াদ শেষ", "Listing expired"],
    time: ["২ দিন আগে", "2 days ago"],
    unread: false,
  },
  {
    id: "n6",
    icon: "Flag",
    title: ["আপনার রিপোর্টে ব্যবস্থা নেওয়া হয়েছে", "Action taken on your report"],
    time: ["৩ দিন আগে", "3 days ago"],
    unread: false,
  },
];