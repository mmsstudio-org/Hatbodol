// HatBodol — homepage + footer public copy registry.
//
// Every public-facing sentence on the homepage and in the footer
// lives here ONCE, as a BASIC Site Setting pair (<id>_bn /
// <id>_en), so an admin can edit all of it from Site Settings.
// The bn/en values below are the defaults: they are seeded into
// the database (prisma/seed.ts upserts DEFAULT_BASIC_SETTINGS,
// which spreads HOME_COPY_SETTING_DEFAULTS) AND used as the code
// fallback, so an existing database that has not re-run the seed
// still shows exactly the copy the site shipped with. A blank
// saved value also falls back to the default, so a field can
// never blank out a section by accident.
//
// Three fields reuse older setting keys instead of minting new
// ones: the hero headline (hero_headline_*), the footer tagline
// (tagline_*) and the organisation name (site_title_*). Their
// defaults below are the copy the homepage/footer actually
// displayed, so wiring them up changes nothing on screen.
//
// Structural micro-labels stay in code on purpose and are NOT
// settings: header/nav link labels, footer column titles and
// link labels, aria labels, loading and skeleton labels, and
// icon names. Dynamic data (listings, stats numbers, categories,
// gallery, blog, module labels) already comes from the database.

export type HomeCopySectionId =
  | "hero"
  | "features"
  | "how"
  | "catalog"
  | "about"
  | "safety_home"
  | "promos"
  | "footer";

export interface HomeCopyField {
  /** Copy id used by components, e.g. "home_hero_sub". */
  id: string;
  section: HomeCopySectionId;
  /** Admin field label [Bangla, English] (without the language suffix). */
  label: [string, string];
  /** Default copy, seeded and used as the code fallback. */
  bn: string;
  en: string;
  /** Character limit per language (counter + server check). */
  limit: number;
  /** Render a textarea in Site Settings instead of an input. */
  textarea?: boolean;
  /** Setting key base when it differs from the copy id. */
  settingKey?: string;
}

export const HOME_COPY_SECTIONS: {
  id: HomeCopySectionId;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
}[] = [
  {
    id: "hero",
    titleBn: "হোমপেজ: হিরো ও পরিসংখ্যান",
    titleEn: "Homepage: hero & stats",
    descBn: "হোমপেজের প্রথম অংশের ব্যাজ, শিরোনাম, বোতাম, আস্থার লাইন ও পরিসংখ্যানের নাম",
    descEn: "Badge, headline, buttons, trust lines and stat labels at the top of the homepage",
  },
  {
    id: "features",
    titleBn: "হোমপেজ: সুবিধা",
    titleEn: "Homepage: features",
    descBn: "“এক জায়গায় সব সুবিধা” অংশের শিরোনাম ও ছয়টি কার্ডের লেখা",
    descEn: "Heading and the six cards in the features section",
  },
  {
    id: "how",
    titleBn: "হোমপেজ: কীভাবে কাজ করে",
    titleEn: "Homepage: how it works",
    descBn: "চার ধাপের শিরোনাম ও প্রতিটি ধাপের লেখা",
    descEn: "Heading and text for the four steps",
  },
  {
    id: "catalog",
    titleBn: "হোমপেজ: শ্রেণি ও বইয়ের তালিকা",
    titleEn: "Homepage: sections & listings",
    descBn: "শ্রেণি, সদ্য পোস্ট করা বই, মডিউল অংশ ও গ্যালারি অংশের শিরোনাম, খালি অবস্থার লেখা",
    descEn: "Headings and empty-state text for the class, fresh books, module and gallery sections",
  },
  {
    id: "about",
    titleBn: "হোমপেজ: আমাদের সম্পর্কে",
    titleEn: "Homepage: about us",
    descBn: "“হাতবদল কী?” অংশের পুরো লেখা, লক্ষ্য, সারসংক্ষেপ ও তথ্যের কার্ড",
    descEn: "The full What is HatBodol section: body, mission, summary points and the information card",
  },
  {
    id: "safety_home",
    titleBn: "হোমপেজ: নিরাপত্তা",
    titleEn: "Homepage: safety",
    descBn: "হোমপেজের নিরাপত্তা অংশের শিরোনাম ও তিনটি কার্ডের লেখা",
    descEn: "Heading and the three cards in the homepage safety section",
  },
  {
    id: "promos",
    titleBn: "হোমপেজ: নতুন বই ও সহায়তা",
    titleEn: "Homepage: new books & support",
    descBn: "নতুন বইয়ের প্রচার অংশ ও সহায়তার আহ্বানের লেখা",
    descEn: "Copy for the new books promo and the support call to action",
  },
  {
    id: "footer",
    titleBn: "ফুটার",
    titleEn: "Footer",
    descBn: "ফুটারের ট্যাগলাইন, এলাকা, আস্থার ব্যাজ, কপিরাইট লাইন ও কৃতিত্বের লেখা",
    descEn: "Footer tagline, base area, trust badges, copyright line and credit",
  },
];

function f(
  id: string,
  section: HomeCopySectionId,
  label: [string, string],
  bn: string,
  en: string,
  limit = 120,
  extra?: { textarea?: boolean; settingKey?: string },
): HomeCopyField {
  return { id, section, label, bn, en, limit, ...extra };
}

export const HOME_COPY_FIELDS: HomeCopyField[] = [
  // ---- Hero + stats -------------------------------------------------
  f("home_hero_badge_live", "hero", ["হিরো ছোট লেখা", "Hero eyebrow"],
    "বই থেকে টিউশন, পড়াশোনার সব দরকার এক জায়গায়", "From books to tuition, everything for study in one place", 80),
  f("home_hero_badge_soon", "hero", ["হিরো ছোট লেখা (বিকল্প)", "Hero eyebrow (alternate)"],
    "বই, টিউটর আর পড়াশোনার আরও অনেক কিছু, একসাথে", "Books, tutors and much more for your studies, together", 80),
  f("home_hero_headline", "hero", ["হিরো শিরোনাম", "Hero headline"],
    "পুরনো বই, নতুন হাতে, সাশ্রয়ী দামে", "Used books, in new hands, at a fair price", 80,
    { settingKey: "hero_headline" }),
  f("home_hero_sub", "hero", ["হিরো উপশিরোনাম", "Hero subheading"],
    "ছাত্রছাত্রীদের মধ্যে SSC, HSC, ভর্তি, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির বই কেনাবেচা আর টিউটর খোঁজার নিরাপদ বোর্ড। অগ্রিম নয়, সামনে দেখে, নগদে।",
    "A safe Bangladesh-based board for students to buy and sell SSC, HSC, admission, university and job-prep books, and find tutors. No advance, inspect in person and pay cash.",
    320, { textarea: true }),
  f("home_cta_browse", "hero", ["বোতাম: বই দেখুন", "Button: browse books"],
    "বই দেখুন", "Browse books", 40),
  f("home_cta_post", "hero", ["বোতাম: বই পোস্ট করুন", "Button: post a book"],
    "বই পোস্ট করুন", "Post a book", 40),
  f("home_hero_trust_1", "hero", ["হিরো আস্থার লাইন ১", "Hero trust line 1"],
    "অগ্রিম পেমেন্ট নেই", "No advance payment", 60),
  f("home_hero_trust_2", "hero", ["হিরো আস্থার লাইন ২", "Hero trust line 2"],
    "আপনার কাছের এলাকা", "Your nearby areas", 60),
  f("home_hero_trust_3", "hero", ["হিরো আস্থার লাইন ৩", "Hero trust line 3"],
    "বিনামূল্যে ব্যবহার", "Free to use", 60),
  f("home_hero_popular", "hero", ["জনপ্রিয় ক্যাটাগরির ব্যাজ", "Popular categories badge"],
    "জনপ্রিয় ৪ ক্যাটাগরি", "4 popular categories", 60),
  f("home_stat_listings", "hero", ["পরিসংখ্যান: সক্রিয় লিস্টিং", "Stat label: active listings"],
    "সক্রিয় লিস্টিং", "Active listings", 40),
  f("home_stat_students", "hero", ["পরিসংখ্যান: শিক্ষার্থী", "Stat label: students"],
    "শিক্ষার্থী", "Students", 40),
  f("home_stat_areas", "hero", ["পরিসংখ্যান: এলাকা", "Stat label: areas"],
    "এলাকা", "Areas", 40),
  f("home_stat_exchanges", "hero", ["পরিসংখ্যান: সম্পন্ন লেনদেন", "Stat label: completed exchanges"],
    "সম্পন্ন লেনদেন", "Completed exchanges", 40),

  // ---- Features ------------------------------------------------------
  f("home_features_eyebrow", "features", ["সুবিধা: ছোট শিরোনাম", "Features eyebrow"],
    "আমরা যা দিচ্ছি", "What we provide", 60),
  f("home_features_title", "features", ["সুবিধা: শিরোনাম", "Features title"],
    "এক জায়গায় সব সুবিধা", "Everything in one place", 80),
  f("home_features_sub", "features", ["সুবিধা: উপশিরোনাম", "Features subheading"],
    "স্থানীয় ছাত্রছাত্রীদের জন্য সহজ, নিরাপদ ও সাশ্রয়ী বই কেনাবেচা।",
    "Easy, safe and affordable book trading built for local students.", 200, { textarea: true }),
  f("home_feature_1_title", "features", ["সুবিধা কার্ড ১: শিরোনাম", "Feature card 1 title"],
    "পুরনো বই কেনাবেচা", "Buy & sell used books", 60),
  f("home_feature_1_text", "features", ["সুবিধা কার্ড ১: লেখা", "Feature card 1 text"],
    "SSC থেকে বিশ্ববিদ্যালয়, সব শ্রেণির পুরনো বই আপনার কাছের শিক্ষার্থীদের কাছে।",
    "From SSC to university, used books from students near you.", 220, { textarea: true }),
  f("home_feature_2_title", "features", ["সুবিধা কার্ড ২: শিরোনাম", "Feature card 2 title"],
    "যাচাইকৃত বিক্রেতা", "Verified sellers", 60),
  f("home_feature_2_text", "features", ["সুবিধা কার্ড ২: লেখা", "Feature card 2 text"],
    "ফোন যাচাইকৃত বিক্রেতা চেনা যাবে, যাতে লেনদেনে ভরসা থাকে।",
    "Phone-verified sellers are clearly marked for trusted deals.", 220, { textarea: true }),
  f("home_feature_3_title", "features", ["সুবিধা কার্ড ৩: শিরোনাম", "Feature card 3 title"],
    "অগ্রিম পেমেন্ট নেই", "No advance payment", 60),
  f("home_feature_3_text", "features", ["সুবিধা কার্ড ৩: লেখা", "Feature card 3 text"],
    "সামনে দেখে, নগদে দিন। জালিয়াতি এড়াতে কখনোই অগ্রিম নয়।",
    "Inspect in person and pay cash. Never pay in advance.", 220, { textarea: true }),
  f("home_feature_4_title", "features", ["সুবিধা কার্ড ৪: শিরোনাম", "Feature card 4 title"],
    "কাছাকাছি এলাকা", "Nearby areas", 60),
  f("home_feature_4_text", "features", ["সুবিধা কার্ড ৪: লেখা", "Feature card 4 text"],
    "আপনার জেলা, উপজেলা আর কাছের এলাকার বই ও টিউটর খুঁজুন।",
    "Find books and tutors in your district, upazila and nearby areas.", 220, { textarea: true }),
  f("home_feature_5_title", "features", ["সুবিধা কার্ড ৫: শিরোনাম", "Feature card 5 title"],
    "সম্পূর্ণ বিনামূল্যে", "Free to use", 60),
  f("home_feature_5_text", "features", ["সুবিধা কার্ড ৫: লেখা", "Feature card 5 text"],
    "কোনো কমিশন বা লিস্টিং ফি নেই; শিক্ষার্থীদের অনুদানে চলে।",
    "No commission or listing fee; supported by student donations.", 220, { textarea: true }),
  f("home_feature_6_title", "features", ["সুবিধা কার্ড ৬: শিরোনাম", "Feature card 6 title"],
    "আরও আসছে", "More coming", 60),
  f("home_feature_6_text", "features", ["সুবিধা কার্ড ৬: লেখা", "Feature card 6 text"],
    "নতুন বই, বই বিনিময়, ফ্রি দিচ্ছি ও মেস সিট, শীঘ্রই।",
    "New books, book swap, giveaways and mess seats, soon.", 220, { textarea: true }),

  // ---- How it works ---------------------------------------------------
  f("home_how_eyebrow", "how", ["কীভাবে কাজ করে: ছোট শিরোনাম", "How it works eyebrow"],
    "কীভাবে কাজ করে", "How it works", 60),
  f("home_how_title", "how", ["কীভাবে কাজ করে: শিরোনাম", "How it works title"],
    "চার ধাপে বই হাতবদল", "Trade a book in four steps", 80),
  f("home_how_1_title", "how", ["ধাপ ১: শিরোনাম", "Step 1 title"], "খুঁজুন", "Search", 40),
  f("home_how_1_text", "how", ["ধাপ ১: লেখা", "Step 1 text"],
    "শ্রেণি, দাম ও এলাকা অনুযায়ী পুরনো বই খুঁজুন।",
    "Find used books by class, price and area.", 180, { textarea: true }),
  f("home_how_2_title", "how", ["ধাপ ২: শিরোনাম", "Step 2 title"],
    "প্রস্তাব পাঠান", "Send a proposal", 40),
  f("home_how_2_text", "how", ["ধাপ ২: লেখা", "Step 2 text"],
    "দাম ও দেখা করার জায়গা ঠিক করে প্রস্তাব দিন।",
    "Set your price and a meetup point.", 180, { textarea: true }),
  f("home_how_3_title", "how", ["ধাপ ৩: শিরোনাম", "Step 3 title"], "দেখা করুন", "Meet up", 40),
  f("home_how_3_text", "how", ["ধাপ ৩: লেখা", "Step 3 text"],
    "জনসমাগমের জায়গায় বই ভালোভাবে দেখে নিন।",
    "Inspect the book in a public place.", 180, { textarea: true }),
  f("home_how_4_title", "how", ["ধাপ ৪: শিরোনাম", "Step 4 title"], "নগদে দিন", "Pay cash", 40),
  f("home_how_4_text", "how", ["ধাপ ৪: লেখা", "Step 4 text"],
    "বই পছন্দ হলে নগদে দাম দিন; কোনো কমিশন নেই।",
    "Pay in cash once you like it. No commission.", 180, { textarea: true }),

  // ---- Catalogue sections ---------------------------------------------
  f("home_catalog_eyebrow", "catalog", ["শ্রেণি: ছোট শিরোনাম", "Classes eyebrow"],
    "শ্রেণি অনুযায়ী", "By section", 60),
  f("home_catalog_title", "catalog", ["শ্রেণি: শিরোনাম", "Classes title"],
    "শ্রেণি ও পরীক্ষা অনুযায়ী বই", "Books by class and exam", 80),
  f("home_catalog_sub", "catalog", ["শ্রেণি: উপশিরোনাম", "Classes subheading"],
    "আপনার শ্রেণি বেছে নিয়ে সরাসরি সেই বিভাগের লিস্টিং দেখুন।",
    "Pick your class to jump straight into that section.", 200, { textarea: true }),
  f("home_catalog_error_title", "catalog", ["শ্রেণি লোড না হলে: শিরোনাম", "Classes error title"],
    "শ্রেণি লোড হয়নি", "Sections did not load", 60),
  f("home_catalog_empty_title", "catalog", ["শ্রেণি না থাকলে: শিরোনাম", "Classes empty title"],
    "এখনো কোনো শ্রেণি নেই", "No sections yet", 60),
  f("home_catalog_empty_sub", "catalog", ["শ্রেণি না থাকলে: লেখা", "Classes empty text"],
    "শ্রেণি যোগ হলে এখানে দেখা যাবে।", "Sections will appear here once added.", 160, { textarea: true }),
  f("home_fresh_eyebrow", "catalog", ["সদ্য পোস্ট: ছোট শিরোনাম", "Fresh books eyebrow"],
    "সাম্প্রতিক", "Recent", 60),
  f("home_fresh_title", "catalog", ["সদ্য পোস্ট: শিরোনাম", "Fresh books title"],
    "সদ্য পোস্ট করা বই", "Freshly posted books", 80),
  f("home_fresh_view_all", "catalog", ["লিংক: সব লিস্টিং দেখুন", "Link: view all listings"],
    "সব লিস্টিং দেখুন", "View all listings", 60),
  f("home_fresh_error_title", "catalog", ["তালিকা লোড না হলে: শিরোনাম", "Listings error title"],
    "তালিকা লোড হয়নি", "Listings did not load", 60),
  f("home_fresh_empty_title", "catalog", ["বই না থাকলে: শিরোনাম", "Fresh books empty title"],
    "এখনো কোনো বই নেই", "No books yet", 60),
  f("home_fresh_empty_sub", "catalog", ["বই না থাকলে: লেখা", "Fresh books empty text"],
    "নতুন লিস্টিং এলে এখানে দেখা যাবে।", "New listings will appear here.", 160, { textarea: true }),
  f("home_try_again", "catalog", ["লোড ব্যর্থ হলে: লেখা", "Load failure text"],
    "আবার চেষ্টা করুন।", "Please try again.", 80),
  f("home_view_all", "catalog", ["লিংক: সব দেখুন", "Link: view all"],
    "সব দেখুন", "View all", 40),
  f("home_listings_suffix", "catalog", ["সংখ্যার পরে: টি লিস্টিং", "Count suffix: listings"],
    "টি লিস্টিং", "listings", 40),
  f("home_stock_in", "catalog", ["নতুন বই: স্টকে আছে", "New book: in stock"],
    "স্টকে আছে", "In stock", 40),
  f("home_stock_out", "catalog", ["নতুন বই: স্টক শেষ", "New book: out of stock"],
    "স্টক শেষ", "Out of stock", 40),
  // Module section subheadings. The section title itself is the
  // module label from the database (Admin > Modules).
  f("home_module_new_books_sub", "catalog", ["মডিউল অংশ: নতুন বই উপশিরোনাম", "Module section: new books subheading"],
    "দোকানের নতুন বই, সদ্য স্টকে এসেছে", "Brand-new books, freshly stocked", 120),
  f("home_module_mess_seats_sub", "catalog", ["মডিউল অংশ: মেস সিট উপশিরোনাম", "Module section: mess seats subheading"],
    "কাছাকাছি মেসে খালি সিট", "Vacant mess seats nearby", 120),
  f("home_module_household_items_sub", "catalog", ["মডিউল অংশ: গৃহস্থালি উপশিরোনাম", "Module section: household subheading"],
    "মেস জীবনের দরকারি জিনিসপত্র", "Everyday things for mess life", 120),
  f("home_module_mess_leaving_bundle_sub", "catalog", ["মডিউল অংশ: মেস ছাড়ছি উপশিরোনাম", "Module section: mess leaving subheading"],
    "একসাথে পুরো সেট, এক দামে", "A full set together, at one price", 120),
  f("home_module_giveaway_sub", "catalog", ["মডিউল অংশ: ফ্রি দিচ্ছি উপশিরোনাম", "Module section: giveaway subheading"],
    "টাকা নয়, শুধু দিয়ে দেওয়া", "Free to a good home, no money involved", 120),
  f("home_module_book_swap_sub", "catalog", ["মডিউল অংশ: বই অদলবদল উপশিরোনাম", "Module section: book swap subheading"],
    "তোমার বই দাও, অন্য বই নাও", "Give your book, take another", 120),
  f("home_gallery_eyebrow", "catalog", ["গ্যালারি অংশ: ছোট শিরোনাম", "Gallery section eyebrow"],
    "গ্যালারি", "Gallery", 60),
  f("home_gallery_title", "catalog", ["গ্যালারি অংশ: শিরোনাম", "Gallery section title"],
    "ছবি ও ভিডিওতে আমাদের কাজ", "Our work in photos and videos", 80),
  f("home_gallery_sub", "catalog", ["গ্যালারি অংশ: উপশিরোনাম", "Gallery section subheading"],
    "পেশাদার কনটেন্ট, টিউটোরিয়াল, ছবি আর ভিডিও এক জায়গায়",
    "Professional content, tutorials, photos and videos in one place", 200, { textarea: true }),
  f("home_gallery_see_more", "catalog", ["গ্যালারি অংশ: আরো দেখুন", "Gallery section: see more"],
    "আরো দেখুন", "See more", 40),

  // ---- About ------------------------------------------------------------
  f("home_about_eyebrow", "about", ["সম্পর্কে: ছোট শিরোনাম", "About eyebrow"],
    "আমাদের সম্পর্কে", "About us", 60),
  f("home_about_title", "about", ["সম্পর্কে: শিরোনাম", "About title"],
    "হাতবদল কী?", "What is HatBodol?", 80),
  f("home_about_body", "about", ["সম্পর্কে: মূল লেখা", "About body"],
    "হাতবদল ছাত্রছাত্রীদের জন্য একটি ফ্রি কমিউনিটি প্ল্যাটফর্ম, বই কেনাবেচা ও টিউটর খোঁজার বোর্ড। SSC, HSC, ভর্তি পরীক্ষা, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির পুরনো বই একই হাত থেকে আরেক হাতে পৌঁছাতে সাহায্য করাই আমাদের লক্ষ্য। কোনো লেনদেনে অগ্রিম টাকা লাগে না, সামনে দেখে, নগদে দেওয়া হয়।",
    "HatBodol is a free community platform for book exchange and tutor-finding Bangladesh-based board for students. Our goal is to help used SSC, HSC, admission, university and job-prep books move from one hand to another. No advance payment is ever required, you inspect the book in person and pay cash.",
    700, { textarea: true }),
  f("home_about_mission_label", "about", ["লক্ষ্যের লেবেল", "Mission label"],
    "আমাদের লক্ষ্য:", "Our mission:", 40),
  f("home_about_mission", "about", ["আমাদের লক্ষ্য", "Our mission"],
    "প্রতিটি বই যেন কম দামে আরেকজনের কাজে লাগে, এবং জালিয়াতি ছাড়া নিরাপদে হাতবদল হয়।",
    "So that every book is affordable and changes hands safely, without fraud.",
    300, { textarea: true }),
  f("home_about_point_1", "about", ["সারসংক্ষেপ ১", "Summary point 1"],
    "বাংলাদেশভিত্তিক শিক্ষার্থীদের বোর্ড।", "A Bangladesh-based board for students.", 120),
  f("home_about_point_2", "about", ["সারসংক্ষেপ ২", "Summary point 2"],
    "ফ্রি কমিউনিটি প্ল্যাটফর্ম, স্বেচ্ছাসেবী পরিচালিত।", "Free community platform, volunteer-run.", 120),
  f("home_about_point_3", "about", ["সারসংক্ষেপ ৩", "Summary point 3"],
    "কোনো কমিশন বা অগ্রিম নেই।", "No commission and no advance payment.", 120),
  f("home_about_point_4", "about", ["সারসংক্ষেপ ৪", "Summary point 4"],
    "ফোন যাচাই ও রিপোর্ট ব্যবস্থা।", "Phone verification and reporting.", 120),
  f("home_about_info_title", "about", ["তথ্যের কার্ড: শিরোনাম", "Information card title"],
    "আমাদের তথ্য", "Our information", 60),
  f("home_about_org_label", "about", ["তথ্য: প্রতিষ্ঠান লেবেল", "Info label: organisation"],
    "প্রতিষ্ঠান", "Organisation", 40),
  f("home_about_org_value", "about", ["তথ্য: প্রতিষ্ঠানের নাম", "Info value: organisation name"],
    "হাতবদল", "HatBodol", 40, { settingKey: "site_title" }),
  f("home_about_base_label", "about", ["তথ্য: কেন্দ্র লেবেল", "Info label: base"],
    "কেন্দ্র", "Base", 40),
  f("home_about_base_value", "about", ["তথ্য: কেন্দ্রের নাম", "Info value: base"],
    "বাংলাদেশ", "Bangladesh", 60),
  f("home_about_community_label", "about", ["তথ্য: সম্প্রদায় লেবেল", "Info label: community"],
    "সম্প্রদায়", "Community", 40),
  f("home_about_students_suffix", "about", ["তথ্য: শিক্ষার্থী শব্দ", "Info suffix: students"],
    "শিক্ষার্থী", "students", 40),
  f("home_about_areas_label", "about", ["তথ্য: এলাকা লেবেল", "Info label: areas"],
    "এলাকা", "Areas", 40),
  f("home_about_areas_suffix", "about", ["তথ্য: এলাকার সংখ্যার পরে", "Info suffix: areas"],
    "টি", "areas", 40),
  f("home_about_contact_label", "about", ["তথ্য: যোগাযোগ লেবেল", "Info label: contact"],
    "যোগাযোগ", "Contact", 40),
  f("home_about_model_label", "about", ["তথ্য: মডেল লেবেল", "Info label: model"],
    "মডেল", "Model", 40),
  f("home_about_model_value", "about", ["তথ্য: মডেলের বিবরণ", "Info value: model"],
    "ফ্রি কমিউনিটি প্ল্যাটফর্ম · অনুদানভিত্তিক", "Free community platform · donation based", 80),
  f("home_about_no_data", "about", ["তথ্য না থাকলে", "Info: no data"],
    "তথ্য নেই", "No data", 40),
  f("home_support_cta", "about", ["বোতাম: সহায়তা করুন", "Button: support"],
    "সহায়তা করুন", "Support HatBodol", 60),

  // ---- Safety (homepage) ------------------------------------------------
  f("home_safety_eyebrow", "safety_home", ["নিরাপত্তা: ছোট শিরোনাম", "Safety eyebrow"],
    "নিরাপত্তা", "Trust & safety", 60),
  f("home_safety_title", "safety_home", ["নিরাপত্তা: শিরোনাম", "Safety title"],
    "নিরাপদে লেনদেন করুন", "Deal safely", 80),
  f("home_safety_sub", "safety_home", ["নিরাপত্তা: উপশিরোনাম", "Safety subheading"],
    "সব লেনদেন ব্যবহারকারীর মধ্যে সরাসরি, তাই কয়েকটি নিয়ম মনে রাখুন।",
    "Every deal happens directly between users, keep these rules in mind.", 220, { textarea: true }),
  f("home_safety_1_title", "safety_home", ["নিরাপত্তা কার্ড ১: শিরোনাম", "Safety card 1 title"],
    "জনসমাগমে দেখা করুন", "Meet in a public place", 60),
  f("home_safety_1_text", "safety_home", ["নিরাপত্তা কার্ড ১: লেখা", "Safety card 1 text"],
    "লাইব্রেরি, ক্যাম্পাস গেট বা টাউন হলের মতো ভিড়ের জায়গায় দেখা করুন।",
    "Meet at a library, campus gate or town hall, never alone.", 220, { textarea: true }),
  f("home_safety_2_title", "safety_home", ["নিরাপত্তা কার্ড ২: শিরোনাম", "Safety card 2 title"],
    "অগ্রিম টাকা দেবেন না", "Never pay in advance", 60),
  f("home_safety_2_text", "safety_home", ["নিরাপত্তা কার্ড ২: লেখা", "Safety card 2 text"],
    "বই হাতে পেয়ে, দেখে নিয়ে তারপর নগদে দাম দিন।",
    "Pay only after you have the book in hand.", 220, { textarea: true }),
  f("home_safety_3_title", "safety_home", ["নিরাপত্তা কার্ড ৩: শিরোনাম", "Safety card 3 title"],
    "সমস্যা হলে রিপোর্ট করুন", "Report any problem", 60),
  f("home_safety_3_text", "safety_home", ["নিরাপত্তা কার্ড ৩: লেখা", "Safety card 3 text"],
    "প্রতারণা বা সন্দেহ হলে লিস্টিংটি রিপোর্ট করুন, ব্যবস্থা নেওয়া হবে।",
    "Report suspicious listings and we will take action.", 220, { textarea: true }),

  // ---- Promos -------------------------------------------------------------
  f("home_promo_badge_default", "promos", ["নতুন বই ব্যাজ (লোডের সময়)", "New books badge (while loading)"],
    "নতুন বই", "New books", 40),
  f("home_promo_badge_live", "promos", ["নতুন বই ব্যাজ (চালু থাকলে)", "New books badge (live)"],
    "এখন চালু আছে", "Now live", 40),
  f("home_promo_badge_soon", "promos", ["নতুন বই ব্যাজ (আসছে)", "New books badge (coming soon)"],
    "শীঘ্রই আসছে", "Coming soon", 40),
  f("home_promo_title", "promos", ["নতুন বই প্রচার: শিরোনাম", "New books promo title"],
    "নতুন ও অরিজিনাল বই, শ্রেণি অনুযায়ী", "Brand-new, original books, by section", 100),
  f("home_promo_body_live", "promos", ["নতুন বই প্রচার: লেখা (চালু থাকলে)", "New books promo body (live)"],
    "SSC, HSC, ভর্তি, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির জন্য শ্রেণিভিত্তিক নতুন বইয়ের সেকশন এখন চালু আছে।",
    "Section-wise new book shelves for SSC, HSC, admission, university and job prep are now live.",
    360, { textarea: true }),
  f("home_promo_body_soon", "promos", ["নতুন বই প্রচার: লেখা (আসছে)", "New books promo body (coming soon)"],
    "ভবিষ্যতে আমরা নতুন বইও সরবরাহ করব। SSC, HSC, ভর্তি, বিশ্ববিদ্যালয় ও চাকরির প্রস্তুতির জন্য শ্রেণিভিত্তিক নতুন বইয়ের সেকশন প্রস্তুত হচ্ছে।",
    "In the future we will also supply new books. Section-wise new book shelves for SSC, HSC, admission, university and job prep are being prepared.",
    420, { textarea: true }),
  f("home_promo_cta_live", "promos", ["নতুন বই বোতাম (চালু থাকলে)", "New books button (live)"],
    "নতুন বই দেখুন", "Browse new books", 60),
  f("home_promo_cta_soon", "promos", ["নতুন বই বোতাম (আসছে)", "New books button (coming soon)"],
    "নতুন বইয়ের বিস্তারিত", "See new books plan", 60),
  f("home_promo_point_1", "promos", ["নতুন বই সুবিধা ১", "New books point 1"],
    "শ্রেণিভিত্তিক সেকশন", "Section-wise shelves", 80),
  f("home_promo_point_2", "promos", ["নতুন বই সুবিধা ২", "New books point 2"],
    "নতুন দামে ছাড়", "Discounts on new titles", 80),
  f("home_promo_point_3", "promos", ["নতুন বই সুবিধা ৩", "New books point 3"],
    "কাছাকাছি ডেলিভারি (পরিকল্পিত)", "Nearby delivery (planned)", 80),
  f("home_promo_point_4", "promos", ["নতুন বই সুবিধা ৪", "New books point 4"],
    "অর্ডার ও স্টক ম্যানেজমেন্ট", "Orders & stock management", 80),
  f("home_support_title", "promos", ["সহায়তার আহ্বান: শিরোনাম", "Support call title"],
    "হাতবদল চালু রাখতে সাহায্য করুন", "Help keep HatBodol running", 100),
  f("home_support_body", "promos", ["সহায়তার আহ্বান: লেখা", "Support call body"],
    "সার্ভার, এসএমএস ওটিপি ও ডোমেইনের খরচ ছাত্রছাত্রীদের অনুদানে চলে। কোনো লিস্টিং বা কমিশন নেই।",
    "Server, SMS OTP and domain costs are covered by student donations. No ads and no commission.",
    360, { textarea: true }),
  f("home_support_button", "promos", ["সহায়তার আহ্বান: বোতাম", "Support call button"],
    "সহায়তা করুন", "Support us", 60),

  // ---- Footer -------------------------------------------------------------
  f("footer_tagline", "footer", ["ফুটার ট্যাগলাইন", "Footer tagline"],
    "ছাত্রছাত্রীদের বই ও টিউটরের বোর্ড",
    "A Bangladesh-based book and tutor board for students", 120,
    { textarea: true, settingKey: "tagline" }),
  f("footer_city", "footer", ["ফুটার: এলাকা", "Footer base area"],
    "বাংলাদেশ", "Bangladesh", 60),
  f("footer_trust_1", "footer", ["ফুটার আস্থার ব্যাজ ১", "Footer trust badge 1"],
    "অগ্রিম পেমেন্ট নেই", "No advance payment", 60),
  f("footer_trust_2", "footer", ["ফুটার আস্থার ব্যাজ ২", "Footer trust badge 2"],
    "কোনো কমিশন নেই", "No commission", 60),
  f("footer_trust_3", "footer", ["ফুটার আস্থার ব্যাজ ৩", "Footer trust badge 3"],
    "ফ্রি কমিউনিটি প্ল্যাটফর্ম, স্বেচ্ছাসেবী পরিচালিত", "Free community platform, volunteer-run", 80),
  f("footer_copyright_note", "footer", ["কপিরাইট লাইনের লেখা", "Copyright line text"],
    "ফ্রি কমিউনিটি প্ল্যাটফর্ম, স্বেচ্ছাসেবী পরিচালিত। কোনো কমিশন নেই।",
    "Free community platform, volunteer-run. No commission.", 160, { textarea: true }),
  f("footer_credit_label", "footer", ["কৃতিত্বের লেবেল", "Credit label"],
    "নির্মিত ও রক্ষণাবেক্ষণে", "Developed and maintained by", 80),
  f("footer_credit_name", "footer", ["কৃতিত্বের নাম", "Credit name"],
    "MMS Studio", "MMS Studio", 60),
  f("footer_credit_url", "footer", ["কৃতিত্বের লিংক (URL)", "Credit link (URL)"],
    "https://mmsstudio-org.github.io", "https://mmsstudio-org.github.io", 500),
];

/** Setting key base for a field (hero_headline, tagline, ...). */
export function homeCopySettingKey(field: HomeCopyField): string {
  return field.settingKey ?? field.id;
}

/** Flat BASIC defaults for seeding + the settings allowlist. */
export const HOME_COPY_SETTING_DEFAULTS: Record<string, unknown> =
  Object.fromEntries(
    HOME_COPY_FIELDS.flatMap((field) => {
      const base = homeCopySettingKey(field);
      return [
        [`${base}_bn`, field.bn],
        [`${base}_en`, field.en],
      ];
    }),
  );

/** Character limits for the counter + server length check. */
export const HOME_COPY_LIMITS: Record<string, number> = Object.fromEntries(
  HOME_COPY_FIELDS.flatMap((field) => {
    const base = homeCopySettingKey(field);
    return [
      [`${base}_bn`, field.limit],
      [`${base}_en`, field.limit],
    ];
  }),
);

export type HomeCopy = Record<string, [string, string]>;

/** The shipped copy, used before settings load and as fallback. */
export const DEFAULT_HOME_COPY: HomeCopy = Object.fromEntries(
  HOME_COPY_FIELDS.map((field) => [field.id, [field.bn, field.en]]),
);

/**
 * Merge saved BASIC settings over the defaults. A missing or
 * blank value keeps the default, so an unseeded database (or a
 * cleared field) shows the shipped copy, never an empty string.
 */
export function resolveHomeCopy(
  settings: Record<string, unknown>,
): HomeCopy {
  const out: HomeCopy = {};
  for (const field of HOME_COPY_FIELDS) {
    const base = homeCopySettingKey(field);
    const bn = settings[`${base}_bn`];
    const en = settings[`${base}_en`];
    out[field.id] = [
      typeof bn === "string" && bn.trim() ? bn : field.bn,
      typeof en === "string" && en.trim() ? en : field.en,
    ];
  }
  return out;
}
