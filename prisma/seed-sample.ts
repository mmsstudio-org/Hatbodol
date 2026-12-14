// HatBodol sample data seed. LOCAL DEVELOPMENT ONLY.
//
// Run with `npm run db:seed:sample` after `npm run db:seed`.
// This script is never called by the main seed and refuses to run
// when NODE_ENV=production. Everything it creates is clearly
// marked: fixed `sample-...` ids, `sample+...@hatbodol.test`
// emails, `[Sample]` titles and `SAMPLE...` transaction ids, so
// sample rows are easy to find and delete (see docs/sample-data.md).
// Every write is an upsert on a fixed id or unique key, so the
// script is idempotent and safe to re-run.
//
// Side effects for local testing (documented in docs/sample-data.md):
// the Mymensingh Sadar area chain and its launch areas are enabled,
// and every module flag is turned on, so sample listings in every
// module are visible without manual admin clicks. Turn them back
// off in Admin > Areas / Admin > Modules when you do not want them.

import db from "../src/lib/db";

if (process.env.NODE_ENV === "production") {
  console.error(
    "Refusing to seed sample data: NODE_ENV=production. " +
      "Sample data is for local development only.",
  );
  process.exit(1);
}

const now = new Date();
const hoursFromNow = (h: number) => new Date(now.getTime() + h * 3_600_000);
const daysFromNow = (d: number) => hoursFromNow(d * 24);

/** Minimal Tiptap document from plain paragraphs (blog + gallery). */
const tiptapDoc = (paragraphs: string[]) => ({
  type: "doc",
  content: paragraphs.map((text) => ({
    type: "paragraph",
    content: [{ type: "text", text }],
  })),
});

async function enableLaunchAreas() {
  const sadar = await db.addressNode.findUnique({
    where: { slug: "mymensingh_sadar" },
    select: { id: true, parentId: true },
  });
  if (!sadar) {
    throw new Error(
      "Mymensingh Sadar area not found. Run `npm run db:seed` first, " +
        "then `npm run db:seed:sample`.",
    );
  }
  // Enable the ancestor chain (division > district > upazila) so the
  // launch areas are actually visible, then the launch areas.
  const chain: string[] = [sadar.id];
  let parentId = sadar.parentId;
  while (parentId) {
    const parent = await db.addressNode.findUnique({
      where: { id: parentId },
      select: { id: true, parentId: true },
    });
    if (!parent) break;
    chain.push(parent.id);
    parentId = parent.parentId;
  }
  await db.addressNode.updateMany({
    where: { id: { in: chain } },
    data: { isEnabled: true },
  });
  const launchSlugs = [
    "bau-campus",
    "charpara",
    "ganginarpar",
    "kachijhuli",
    "maskanda",
    "medical-college",
    "town-hall",
  ];
  await db.addressNode.updateMany({
    where: { slug: { in: launchSlugs } },
    data: { isEnabled: true },
  });
  const areas = await db.addressNode.findMany({
    where: { slug: { in: launchSlugs } },
    select: { id: true, slug: true },
  });
  if (areas.length === 0) {
    throw new Error(
      "No launch areas found under Mymensingh Sadar. " +
        "Run `npm run db:seed` first.",
    );
  }
  const bySlug = new Map(areas.map((a: { id: string; slug: string }) => [a.slug, a.id]));
  return {
    kachijhuli: bySlug.get("kachijhuli") ?? areas[0].id,
    charpara: bySlug.get("charpara") ?? areas[0].id,
    ganginarpar: bySlug.get("ganginarpar") ?? areas[0].id,
    maskanda: bySlug.get("maskanda") ?? areas[0].id,
  };
}

async function ensureCategories() {
  // Same rows the main seed creates; upserted here only so the
  // sample seed also works on a database where categories were
  // cleared. Existing labels are never overwritten.
  const categories = [
    ["ssc", "এসএসসি", "SSC"],
    ["hsc", "HSC", "HSC"],
    ["admission", "ভর্তি পরীক্ষা", "Admission"],
    ["university", "বিশ্ববিদ্যালয়", "University"],
    ["fiction", "গল্প-উপন্যাস", "Fiction"],
    ["general", "সাধারণ", "General"],
  ] as const;
  const ids: Record<string, string> = {};
  for (const [i, [key, bn, en]] of categories.entries()) {
    const row = await db.category.upsert({
      where: { key },
      update: {},
      create: { key, labelBn: bn, labelEn: en, sortOrder: i },
      select: { id: true },
    });
    ids[key] = row.id;
  }
  return ids;
}

async function main() {
  const area = await enableLaunchAreas();
  const cat = await ensureCategories();

  // Turn every module on for local testing (see header note).
  await db.moduleFlag.updateMany({ data: { isEnabled: true } });

  // --- Sample users (seller, two buyers; no admin sample account) ---
  const seller = await db.user.upsert({
    where: { id: "sample-user-seller" },
    update: { areaId: area.kachijhuli, onboardingCompletedAt: now },
    create: {
      id: "sample-user-seller",
      name: "[Sample] রফিকুল ইসলাম",
      firstName: "রফিকুল",
      email: "sample+seller@hatbodol.test",
      emailVerified: now,
      phone: "+8801700000001",
      phoneVerifiedAt: now,
      isAdultDeclared: true,
      confirmedDeals: 3,
      onboardingCompletedAt: now,
      areaId: area.kachijhuli,
    },
    select: { id: true },
  });
  const buyer = await db.user.upsert({
    where: { id: "sample-user-buyer" },
    update: { areaId: area.charpara, onboardingCompletedAt: now },
    create: {
      id: "sample-user-buyer",
      name: "[Sample] তানিয়া আক্তার",
      firstName: "তানিয়া",
      email: "sample+buyer@hatbodol.test",
      emailVerified: now,
      phone: "+8801700000002",
      phoneVerifiedAt: now,
      isAdultDeclared: true,
      supporter: true,
      confirmedDeals: 1,
      onboardingCompletedAt: now,
      areaId: area.charpara,
    },
    select: { id: true },
  });
  const buyer2 = await db.user.upsert({
    where: { id: "sample-user-buyer-2" },
    update: { areaId: area.ganginarpar, onboardingCompletedAt: now },
    create: {
      id: "sample-user-buyer-2",
      name: "[Sample] সাকিব হাসান",
      firstName: "সাকিব",
      email: "sample+buyer2@hatbodol.test",
      emailVerified: now,
      isAdultDeclared: true,
      onboardingCompletedAt: now,
      areaId: area.ganginarpar,
    },
    select: { id: true },
  });

  // --- Sample listings across modules and statuses ---
  // Structural seed types: the generated Prisma client in some
  // environments carries no model types, so the shapes are spelled
  // out here (enum values match prisma/schema.prisma).
  type ListingSeed = {
    id: string;
    slug: string;
    sellerId: string;
    module:
      | "BOOKS"
      | "NEW_BOOKS"
      | "MESS_SEATS"
      | "HOUSEHOLD_ITEMS"
      | "MESS_LEAVING"
      | "GIVEAWAY"
      | "BOOK_SWAP";
    gender?: "MALE" | "FEMALE";
    swapWanted?: string;
    bundleItems?: string[];
    title: string;
    author: string | null;
    categoryId: string;
    classExam?: string;
    edition?: string;
    condition: "NEW" | "GOOD" | "FAIR";
    price: number;
    originalPrice?: number;
    description: string;
    status: "REVIEW" | "ACTIVE" | "RESERVED" | "SOLD" | "REJECTED";
    areaId: string;
    viewCount?: number;
    reportCount?: number;
    reviewNote?: string;
    resubmitCount?: number;
    publishedAt?: Date;
    reservedAt?: Date;
    reservedUntil?: Date;
    soldAt?: Date;
    expiresAt?: Date;
  };
  const listings: ListingSeed[] = [
    {
      id: "sample-listing-book-active",
      slug: "sample-ssc-physics-guide",
      sellerId: seller.id,
      module: "BOOKS",
      title: "[Sample] এসএসসি পদার্থবিজ্ঞান গাইড",
      author: "নিউটন প্রকাশনী",
      categoryId: cat.ssc,
      classExam: "SSC",
      edition: "2025",
      condition: "GOOD",
      price: 250,
      originalPrice: 450,
      description:
        "[Sample] এসএসসি পদার্থবিজ্ঞানের সম্পূর্ণ গাইড। সব অধ্যায়ের নোট ও মডেল টেস্ট আছে। কাচিঝুলি থেকে নিতে হবে।",
      status: "ACTIVE",
      areaId: area.kachijhuli,
      viewCount: 42,
      reportCount: 1,
      publishedAt: daysFromNow(-2),
      expiresAt: daysFromNow(28),
    },
    {
      id: "sample-listing-book-review",
      slug: "sample-hsc-chemistry",
      sellerId: seller.id,
      module: "BOOKS",
      title: "[Sample] এইচএসসি রসায়ন ১ম পত্র",
      author: "হাজারী ও নাগ",
      categoryId: cat.hsc,
      classExam: "HSC",
      condition: "FAIR",
      price: 300,
      originalPrice: 520,
      description:
        "[Sample] এইচএসসি রসায়ন প্রথম পত্র। কিছু পাতায় দাগ আছে, বাকি সব ঠিক আছে।",
      status: "REVIEW",
      areaId: area.kachijhuli,
    },
    {
      id: "sample-listing-book-reserved",
      slug: "sample-admission-english",
      sellerId: seller.id,
      module: "BOOKS",
      title: "[Sample] ভর্তি পরীক্ষা ইংরেজি প্রস্তুতি",
      author: "এমপি৩ প্রকাশনী",
      categoryId: cat.admission,
      classExam: "Admission",
      condition: "GOOD",
      price: 400,
      originalPrice: 650,
      description:
        "[Sample] বিশ্ববিদ্যালয় ভর্তি পরীক্ষার ইংরেজি প্রস্তুতির বই। গত বছরের প্রশ্নসহ।",
      status: "RESERVED",
      areaId: area.charpara,
      viewCount: 87,
      publishedAt: daysFromNow(-5),
      reservedAt: now,
      reservedUntil: hoursFromNow(72),
      expiresAt: daysFromNow(25),
    },
    {
      id: "sample-listing-book-sold",
      slug: "sample-fiction-novel",
      sellerId: seller.id,
      module: "BOOKS",
      title: "[Sample] হুমায়ূন আহমেদের উপন্যাস",
      author: "হুমায়ূন আহমেদ",
      categoryId: cat.fiction,
      condition: "GOOD",
      price: 180,
      description: "[Sample] জনপ্রিয় উপন্যাস, ভালো অবস্থায় আছে।",
      status: "SOLD",
      areaId: area.ganginarpar,
      viewCount: 120,
      publishedAt: daysFromNow(-20),
      soldAt: daysFromNow(-3),
    },
    {
      id: "sample-listing-book-rejected",
      slug: "sample-university-notes",
      sellerId: seller.id,
      module: "BOOKS",
      title: "[Sample] বিশ্ববিদ্যালয় নোট (অসম্পূর্ণ তথ্য)",
      author: null,
      categoryId: cat.university,
      condition: "FAIR",
      price: 150,
      description: "[Sample] নোট বিক্রি।",
      status: "REJECTED",
      areaId: area.maskanda,
      reviewNote:
        "[Sample] বর্ণনায় যথেষ্ট তথ্য নেই। বিষয় ও সেমিস্টার লিখে আবার পাঠান।",
      resubmitCount: 1,
    },
    {
      id: "sample-listing-new-book",
      slug: "sample-new-book-hsc-biology",
      sellerId: seller.id,
      module: "NEW_BOOKS",
      title: "[Sample] নতুন বই: এইচএসসি জীববিজ্ঞান",
      author: "আজমল স্যার",
      categoryId: cat.hsc,
      classExam: "HSC",
      condition: "NEW",
      price: 550,
      originalPrice: 620,
      description:
        "[Sample] একদম নতুন, পলিথিন মোড়ানো এইচএসসি জীববিজ্ঞান বই।",
      status: "ACTIVE",
      areaId: area.kachijhuli,
      publishedAt: daysFromNow(-1),
      expiresAt: daysFromNow(29),
    },
    {
      id: "sample-listing-mess-seat",
      slug: "sample-mess-seat-kachijhuli",
      sellerId: seller.id,
      module: "MESS_SEATS",
      gender: "MALE",
      title: "[Sample] কাচিঝুলিতে ছাত্র মেসে একটি সিট",
      author: null,
      categoryId: cat.general,
      condition: "GOOD",
      price: 2500,
      description:
        "[Sample] কাচিঝুলি এলাকায় ছাত্র মেসে একটি সিট খালি। মাসিক ভাড়া সিটপ্রতি, খাবার আলাদা।",
      status: "ACTIVE",
      areaId: area.kachijhuli,
      publishedAt: daysFromNow(-1),
      expiresAt: daysFromNow(29),
    },
    {
      id: "sample-listing-household",
      slug: "sample-household-table-fan",
      sellerId: seller.id,
      module: "HOUSEHOLD_ITEMS",
      title: "[Sample] টেবিল ফ্যান ও পড়ার টেবিল",
      author: null,
      categoryId: cat.general,
      condition: "GOOD",
      price: 1200,
      originalPrice: 2800,
      description:
        "[Sample] মেস ছাড়ার কারণে টেবিল ফ্যান ও কাঠের পড়ার টেবিল বিক্রি। দুটোই ভালো চলে।",
      status: "ACTIVE",
      areaId: area.charpara,
      publishedAt: daysFromNow(-3),
      expiresAt: daysFromNow(27),
    },
    {
      id: "sample-listing-giveaway",
      slug: "sample-giveaway-old-guides",
      sellerId: seller.id,
      module: "GIVEAWAY",
      title: "[Sample] ফ্রি: পুরনো এসএসসি গাইড সেট",
      author: null,
      categoryId: cat.ssc,
      condition: "FAIR",
      price: 0,
      description:
        "[Sample] পুরনো এসএসসি গাইডের সেট ফ্রি দিচ্ছি। যার দরকার এসে নিয়ে যান।",
      status: "ACTIVE",
      areaId: area.ganginarpar,
      publishedAt: daysFromNow(-1),
      expiresAt: daysFromNow(29),
    },
    {
      id: "sample-listing-swap",
      slug: "sample-book-swap-bangla",
      sellerId: seller.id,
      module: "BOOK_SWAP",
      swapWanted: "[Sample] এইচএসসি বাংলা ২য় পত্র গাইড",
      title: "[Sample] বই অদলবদল: এইচএসসি বাংলা ১ম পত্র",
      author: null,
      categoryId: cat.hsc,
      condition: "GOOD",
      price: 0,
      description:
        "[Sample] আমার এইচএসসি বাংলা প্রথম পত্রের বদলে দ্বিতীয় পত্রের গাইড চাই।",
      status: "ACTIVE",
      areaId: area.maskanda,
      publishedAt: daysFromNow(-2),
      expiresAt: daysFromNow(28),
    },
    {
      id: "sample-listing-bundle",
      slug: "sample-mess-leaving-bundle",
      sellerId: seller.id,
      module: "MESS_LEAVING",
      bundleItems: [
        "[Sample] খাট ও তোশক",
        "[Sample] পড়ার টেবিল ও চেয়ার",
        "[Sample] টেবিল ফ্যান",
        "[Sample] বইয়ের তাক",
      ],
      title: "[Sample] মেস ছাড়ছি: পুরো সেট একসাথে",
      author: null,
      categoryId: cat.general,
      condition: "GOOD",
      price: 6000,
      originalPrice: 11000,
      description:
        "[Sample] মেস ছেড়ে বাসায় ফিরছি। খাট, টেবিল, চেয়ার, ফ্যান ও তাক একসাথে বিক্রি।",
      status: "ACTIVE",
      areaId: area.kachijhuli,
      publishedAt: daysFromNow(-1),
      expiresAt: daysFromNow(29),
    },
  ];
  for (const listing of listings) {
    await db.listing.upsert({
      where: { id: listing.id },
      update: listing,
      create: listing,
    });
  }

  // New-book inventory rows (Admin > New Books), separate from the
  // NEW_BOOKS listing above.
  for (const book of [
    {
      id: "sample-newbook-biology",
      title: "[Sample] এইচএসসি জীববিজ্ঞান ১ম পত্র",
      author: "আজমল স্যার",
      publisher: "[Sample] গাজী পাবলিশার্স",
      sectionId: cat.hsc,
      price: 550,
      mrp: 620,
      stock: 12,
      status: "in-stock",
    },
    {
      id: "sample-newbook-ssc-math",
      title: "[Sample] এসএসসি সাধারণ গণিত গাইড",
      author: "[Sample] লেকচার পাবলিকেশন্স",
      publisher: "[Sample] লেকচার পাবলিকেশন্স",
      sectionId: cat.ssc,
      price: 380,
      mrp: 450,
      stock: 3,
      status: "in-stock",
    },
  ]) {
    await db.newBook.upsert({
      where: { id: book.id },
      update: book,
      create: book,
    });
  }

  // --- Sample proposals: pending, accepted/reserved, declined, done ---
  type ProposalSeed = {
    id: string;
    listingId: string;
    buyerId: string;
    offerPrice: number;
    meetupPoint: string;
    preferredTime: string;
    preferredTimeAt?: Date;
    note: string;
    status: "PENDING" | "DECLINED" | "RESERVED" | "DONE";
    declineReason?: string;
    sellerContactRevealed?: boolean;
    sellerNote?: string;
    acceptedAt?: Date;
    reservedAt?: Date;
    completedAt?: Date;
  };
  const proposals: ProposalSeed[] = [
    {
      id: "sample-proposal-pending",
      listingId: "sample-listing-book-active",
      buyerId: buyer.id,
      offerPrice: 220,
      meetupPoint: "কাচিঝুলি মোড়",
      preferredTime: "আগামীকাল বিকেল ৫টা",
      preferredTimeAt: hoursFromNow(24),
      note: "[Sample] বইটি নিতে চাই। কাচিঝুলি মোড়ে দেখা করা যাবে?",
      status: "PENDING",
    },
    {
      id: "sample-proposal-declined",
      listingId: "sample-listing-book-active",
      buyerId: buyer2.id,
      offerPrice: 120,
      meetupPoint: "গাঙ্গিনারপাড়",
      preferredTime: "আজ সন্ধ্যা",
      note: "[Sample] ১২০ টাকায় দিলে এখনই নেব।",
      status: "DECLINED",
      declineReason:
        "[Sample] ধন্যবাদ, তবে এই দামে দেওয়া সম্ভব নয়। ২২০ টাকা হলে জানাবেন।",
    },
    {
      id: "sample-proposal-reserved",
      listingId: "sample-listing-book-reserved",
      buyerId: buyer.id,
      offerPrice: 380,
      meetupPoint: "চরপাড়া মোড়",
      preferredTime: "পরশু সকাল ১১টা",
      preferredTimeAt: hoursFromNow(48),
      note: "[Sample] বইটি আমার জন্য রেখে দিন, পরশু নেব।",
      status: "RESERVED",
      sellerContactRevealed: true,
      sellerNote: "[Sample] ঠিক আছে, চরপাড়া মোড়ে দেখা হবে।",
      acceptedAt: now,
      reservedAt: now,
    },
    {
      id: "sample-proposal-done",
      listingId: "sample-listing-book-sold",
      buyerId: buyer2.id,
      offerPrice: 180,
      meetupPoint: "টাউন হল",
      preferredTime: "গত সপ্তাহে",
      note: "[Sample] উপন্যাসটি নিতে চাই।",
      status: "DONE",
      sellerContactRevealed: true,
      acceptedAt: daysFromNow(-4),
      completedAt: daysFromNow(-3),
    },
  ];
  for (const proposal of proposals) {
    await db.proposal.upsert({
      where: { id: proposal.id },
      update: proposal,
      create: proposal,
    });
  }
  // Point the reserved listing at its reserved proposal.
  await db.listing.update({
    where: { id: "sample-listing-book-reserved" },
    data: { reservedProposalId: "sample-proposal-reserved" },
  });

  // --- Favorites, a report, notifications ---
  for (const [userId, listingId] of [
    [buyer.id, "sample-listing-book-active"],
    [buyer.id, "sample-listing-giveaway"],
    [buyer2.id, "sample-listing-bundle"],
  ] as const) {
    await db.favorite.upsert({
      where: { userId_listingId: { userId, listingId } },
      update: {},
      create: { userId, listingId },
    });
  }

  await db.report.upsert({
    where: { id: "sample-report-open" },
    update: { status: "OPEN" },
    create: {
      id: "sample-report-open",
      reporterId: buyer2.id,
      listingId: "sample-listing-book-active",
      targetUserId: seller.id,
      reason: "[Sample] দাম নিয়ে সন্দেহ",
      details:
        "[Sample] এটি একটি নমুনা রিপোর্ট, অ্যাডমিন রিপোর্ট প্যানেল পরীক্ষার জন্য।",
      priority: "NORMAL",
      status: "OPEN",
    },
  });

  type NotificationSeed = {
    id: string;
    userId: string;
    type:
      | "NEW_PROPOSAL"
      | "RESERVED"
      | "DONATION_VERIFIED"
      | "LISTING_APPROVED"
      | "LISTING_REJECTED";
    titleBn: string;
    titleEn: string;
    bodyBn?: string;
    bodyEn?: string;
    listingId?: string;
    proposalId?: string;
  };
  const notifications: NotificationSeed[] = [
    {
      id: "sample-notification-proposal",
      userId: seller.id,
      type: "NEW_PROPOSAL",
      titleBn: "[Sample] নতুন প্রস্তাব এসেছে",
      titleEn: "[Sample] New proposal received",
      bodyBn: "[Sample] আপনার এসএসসি পদার্থবিজ্ঞান গাইডে একটি প্রস্তাব এসেছে।",
      bodyEn: "[Sample] Someone proposed on your SSC Physics guide.",
      listingId: "sample-listing-book-active",
      proposalId: "sample-proposal-pending",
    },
    {
      id: "sample-notification-reserved",
      userId: buyer.id,
      type: "RESERVED",
      titleBn: "[Sample] বইটি আপনার জন্য রিজার্ভ করা হয়েছে",
      titleEn: "[Sample] The book is reserved for you",
      bodyBn: "[Sample] ৭২ ঘণ্টার মধ্যে দেখা করে বইটি নিন।",
      bodyEn: "[Sample] Meet within 72 hours to collect the book.",
      listingId: "sample-listing-book-reserved",
      proposalId: "sample-proposal-reserved",
    },
    {
      id: "sample-notification-approved",
      userId: seller.id,
      type: "LISTING_APPROVED",
      titleBn: "[Sample] বিজ্ঞাপন অনুমোদিত হয়েছে",
      titleEn: "[Sample] Listing approved",
      listingId: "sample-listing-book-active",
    },
    {
      id: "sample-notification-rejected",
      userId: seller.id,
      type: "LISTING_REJECTED",
      titleBn: "[Sample] বিজ্ঞাপন প্রত্যাখ্যাত হয়েছে",
      titleEn: "[Sample] Listing rejected",
      bodyBn: "[Sample] বর্ণনায় যথেষ্ট তথ্য নেই।",
      bodyEn: "[Sample] The description needs more detail.",
      listingId: "sample-listing-book-rejected",
    },
    {
      id: "sample-notification-donation",
      userId: buyer.id,
      type: "DONATION_VERIFIED",
      titleBn: "[Sample] অনুদান যাচাই হয়েছে",
      titleEn: "[Sample] Donation verified",
      bodyBn: "[Sample] ধন্যবাদ, আপনার অনুদান যাচাই করা হয়েছে।",
      bodyEn: "[Sample] Thank you, your donation was verified.",
    },
  ];
  for (const notification of notifications) {
    await db.notification.upsert({
      where: { id: notification.id },
      update: notification,
      create: notification,
    });
  }

  // --- Blog: one published, one draft ---
  const blogPosts = [
    {
      id: "sample-blog-published",
      slug: "sample-safe-meetup-guide",
      titleBn: "[Sample] নিরাপদে দেখা করে বই কেনার গাইড",
      titleEn: "[Sample] How to meet safely and buy a book",
      excerpt:
        "[Sample] জনবহুল জায়গায় দেখা করুন, বই দেখে তারপর টাকা দিন। অগ্রিম টাকা পাঠাবেন না।",
      content: tiptapDoc([
        "[Sample] এই পোস্টটি নমুনা তথ্য, স্থানীয় পরীক্ষার জন্য তৈরি।",
        "দেখা করার জন্য জনবহুল ও পরিচিত জায়গা বেছে নিন। বই হাতে দেখে, পাতা উল্টে নিশ্চিত হয়ে তারপর টাকা দিন।",
        "কখনো অগ্রিম টাকা পাঠাবেন না। সন্দেহ হলে বিজ্ঞাপনটি রিপোর্ট করুন।",
      ]),
      category: "নিরাপত্তা",
      tags: ["sample", "নিরাপত্তা", "গাইড"],
      status: "PUBLISHED" as const,
      authorId: seller.id,
      publishedAt: daysFromNow(-1),
    },
    {
      id: "sample-blog-draft",
      slug: "sample-draft-post",
      titleBn: "[Sample] খসড়া পোস্ট (প্রকাশিত নয়)",
      titleEn: "[Sample] Draft post (not published)",
      excerpt: "[Sample] এটি একটি খসড়া নমুনা পোস্ট।",
      content: tiptapDoc([
        "[Sample] এই খসড়াটি শুধু অ্যাডমিন ব্লগ তালিকা পরীক্ষার জন্য।",
      ]),
      category: "গাইড",
      tags: ["sample", "খসড়া"],
      status: "DRAFT" as const,
      authorId: seller.id,
      publishedAt: null,
    },
  ];
  for (const post of blogPosts) {
    await db.blogPost.upsert({
      where: { id: post.id },
      update: post,
      create: post,
    });
  }

  // --- Gallery items ---
  const galleryItems = [
    {
      id: "sample-gallery-photo",
      type: "PHOTO" as const,
      titleBn: "[Sample] হাতবদল লোগো",
      titleEn: "[Sample] HatBodol logo",
      descriptionBn: tiptapDoc(["[Sample] নমুনা গ্যালারি ছবি।"]),
      descriptionEn: tiptapDoc(["[Sample] Sample gallery photo."]),
      photoUrl: "/logo.png",
      sortOrder: 0,
      isPublished: true,
    },
    {
      id: "sample-gallery-hidden",
      type: "PHOTO" as const,
      titleBn: "[Sample] লুকানো গ্যালারি আইটেম",
      titleEn: "[Sample] Hidden gallery item",
      descriptionBn: tiptapDoc(["[Sample] এটি প্রকাশিত নয়।"]),
      photoUrl: "/logo.png",
      sortOrder: 1,
      isPublished: false,
    },
    {
      id: "sample-gallery-video",
      type: "VIDEO" as const,
      titleBn: "[Sample] ভিডিও টিউটোরিয়াল (খসড়া)",
      titleEn: "[Sample] Video tutorial (draft)",
      descriptionBn: tiptapDoc([
        "[Sample] আসল ভিডিও বসানোর আগে এটি লুকানো থাকবে।",
      ]),
      youtubeUrl: "https://www.youtube.com/watch?v=samplevideo",
      youtubeId: "samplevideo",
      sortOrder: 2,
      isPublished: false,
    },
  ];
  for (const item of galleryItems) {
    await db.galleryItem.upsert({
      where: { id: item.id },
      update: item,
      create: item,
    });
  }

  // --- Donations: verified (public list) + one pending ---
  const donations = [
    {
      id: "sample-donation-verified-1",
      donorId: buyer.id,
      senderName: "[Sample] তানিয়া আক্তার",
      amount: 200,
      trxId: "SAMPLETRX001",
      shareName: true,
      status: "VERIFIED" as const,
      verifiedAt: daysFromNow(-2),
      note: "[Sample] নমুনা অনুদান।",
    },
    {
      id: "sample-donation-verified-2",
      donorId: null,
      senderName: "[Sample] নাম প্রকাশে অনিচ্ছুক",
      amount: 500,
      trxId: "SAMPLETRX002",
      shareName: false,
      status: "VERIFIED" as const,
      verifiedAt: daysFromNow(-1),
      note: "[Sample] নমুনা অনুদান।",
    },
    {
      id: "sample-donation-pending",
      donorId: buyer2.id,
      senderName: "[Sample] সাকিব হাসান",
      amount: 100,
      trxId: "SAMPLETRX003",
      shareName: true,
      status: "PENDING" as const,
      verifiedAt: null,
      note: "[Sample] যাচাইয়ের অপেক্ষায় থাকা নমুনা অনুদান।",
    },
  ];
  for (const donation of donations) {
    await db.donation.upsert({
      where: { id: donation.id },
      update: donation,
      create: donation,
    });
  }

  console.log(
    [
      "Sample seed done (local development only).",
      `Users: sample+seller@hatbodol.test, sample+buyer@hatbodol.test, sample+buyer2@hatbodol.test`,
      `Listings: ${listings.length} across books/new book/mess seat/household/giveaway/swap/bundle`,
      `Proposals: ${proposals.length} (pending, declined with reason, reserved, done)`,
      "Plus: new-book inventory, favorites, 1 open report, notifications,",
      "blog published + draft, gallery items, donations verified + pending.",
      "Enabled for local testing: Mymensingh Sadar chain, launch areas, all module flags.",
      "Cleanup: see docs/sample-data.md.",
    ].join("\n"),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
