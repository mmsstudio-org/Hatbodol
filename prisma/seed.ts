// HatBodol — seed. Run with `npm run db:seed` after `prisma generate`
// and after the database exists (Neon, separate HatBodol database).
// Idempotent: every write is an upsert, safe to re-run.
// Seeds: categories, the Mymensingh address tree (Division > District
// > Upazila > Area, from the design prompt), limits, module flags
// (Books locked ON, everything else OFF), and default Site Settings.
// The full Bangladesh address list comes from the user later and is
// managed from Admin > Areas; this seed only covers Mymensingh.

import db from "../src/lib/db";
import {
  DEFAULT_BASIC_SETTINGS,
  DEFAULT_TECHNICAL_SETTINGS,
} from "../src/lib/site-settings";

async function main() {
  // Categories (books launch module)
  const categories = [
    ["ssc", "এসএসসি", "SSC"],
    ["hsc", "HSC", "HSC"],
    ["admission", "ভর্তি পরীক্ষা", "Admission"],
    ["university", "বিশ্ববিদ্যালয়", "University"],
    ["bcs", "বিসিএস ও জব প্রস্তুতি", "BCS & Job Prep"],
    ["fiction", "গল্প-উপন্যাস", "Fiction"],
  ] as const;
  for (const [i, [key, bn, en]] of categories.entries()) {
    await db.category.upsert({
      where: { key },
      update: { labelBn: bn, labelEn: en, sortOrder: i },
      create: { key, labelBn: bn, labelEn: en, sortOrder: i },
    });
  }

  // Address tree: Mymensingh Division > Mymensingh District >
  // Mymensingh Sadar (Upazila) > areas from the prompt.
  const division = await db.addressNode.upsert({
    where: { slug: "mymensingh-division" },
    update: {},
    create: {
      level: "DIVISION",
      nameBn: "ময়মনসিংহ",
      nameEn: "Mymensingh",
      slug: "mymensingh-division",
      sortOrder: 0,
    },
  });
  const district = await db.addressNode.upsert({
    where: { slug: "mymensingh-district" },
    update: {},
    create: {
      level: "DISTRICT",
      nameBn: "ময়মনসিংহ",
      nameEn: "Mymensingh",
      slug: "mymensingh-district",
      parentId: division.id,
      sortOrder: 0,
    },
  });
  const upazila = await db.addressNode.upsert({
    where: { slug: "mymensingh-sadar" },
    update: {},
    create: {
      level: "UPAZILA",
      nameBn: "ময়মনসিংহ সদর",
      nameEn: "Mymensingh Sadar",
      slug: "mymensingh-sadar",
      parentId: district.id,
      sortOrder: 0,
    },
  });
  const areas = [
    ["kachijhuli", "কাচিঝুলি", "Kachijhuli"],
    ["ganginarpar", "গাঙ্গিনারপাড়", "Ganginarpar"],
    ["charpara", "চরপাড়া", "Charpara"],
    ["town-hall", "টাউন হল", "Town Hall"],
    ["maskanda", "মাসকান্দা", "Maskanda"],
    ["bau-campus", "বাউ ক্যাম্পাস", "BAU Campus"],
    ["medical-college", "মেডিকেল কলেজ", "Medical College"],
  ] as const;
  for (const [i, [slug, bn, en]] of areas.entries()) {
    await db.addressNode.upsert({
      where: { slug },
      update: { nameBn: bn, nameEn: en },
      create: {
        level: "AREA",
        nameBn: bn,
        nameEn: en,
        slug,
        parentId: upazila.id,
        sortOrder: i,
      },
    });
  }

  // Limits (from the design prompt)
  const limits = [
    ["active_listings", "সক্রিয় বিজ্ঞাপন", "Active listings", 5, 20, "2 confirmed deals"],
    ["weekly_posts", "সাপ্তাহিক পোস্ট", "Weekly posts", 5, 15, "2 confirmed deals"],
    ["daily_proposals", "দৈনিক প্রস্তাব", "Daily proposals", 10, 30, "2 confirmed deals"],
    ["active_proposals", "সক্রিয় প্রস্তাব", "Active proposals", 10, 30, "2 confirmed deals"],
    ["photos_per_listing", "প্রতি বিজ্ঞাপনে ছবি", "Photos per listing", 4, 4, null],
  ] as const;
  for (const [key, bn, en, n, t, rule] of limits) {
    await db.limitConfig.upsert({
      where: { key },
      update: { newUserValue: n, trustedUserValue: t, promotionRule: rule },
      create: {
        key,
        labelBn: bn,
        labelEn: en,
        newUserValue: n,
        trustedUserValue: t,
        promotionRule: rule,
      },
    });
  }

  // Module flags: Books locked ON, everything else OFF.
  const modules = [
    ["books", "পুরনো বই", "Used Books", true, true],
    ["new_books", "নতুন বই", "New Books", false, false],
    ["mess_seats", "মেস সিট", "Mess Seats", false, false],
    ["household_items", "গৃহস্থালি জিনিস", "Household Items", false, false],
    ["giveaway", "ফ্রি দিচ্ছি", "Giveaway", false, false],
    ["book_swap", "বই অদলবদল", "Book Swap", false, false],
  ] as const;
  for (const [key, bn, en, enabled, locked] of modules) {
    await db.moduleFlag.upsert({
      where: { key },
      update: { labelBn: bn, labelEn: en, isLocked: locked },
      create: {
        key,
        labelBn: bn,
        labelEn: en,
        isEnabled: enabled,
        isLocked: locked,
      },
    });
  }

  // Default Site Settings (only when the key does not exist yet)
  for (const [key, value] of Object.entries(DEFAULT_BASIC_SETTINGS)) {
    await db.siteSetting.upsert({
      where: { segment_key: { segment: "BASIC", key } },
      update: {},
      create: { segment: "BASIC", key, value: value as never },
    });
  }
  for (const [key, value] of Object.entries(DEFAULT_TECHNICAL_SETTINGS)) {
    await db.siteSetting.upsert({
      where: { segment_key: { segment: "TECHNICAL", key } },
      update: {},
      create: {
        segment: "TECHNICAL",
        key,
        value: value as never,
        isSecret:
          key.includes("token") ||
          key.includes("key") ||
          key.includes("password") ||
          key.includes("secret"),
      },
    });
  }

  // Dynamic roles: permissions + a system Moderator role
  // (Review / Reports / Users only). Super Admin manages roles;
  // everyone else starts as a plain USER.
  const permissionKeys = [
    "admin.dashboard",
    "admin.review",
    "admin.reports",
    "admin.users",
    "admin.listings",
    "admin.new_books",
    "admin.donations",
    "admin.limits",
    "admin.modules",
    "admin.areas",
    "admin.audit",
    "site_settings.basic",
    "site_settings.technical",
  ] as const;
  const permissionIds: Record<string, string> = {};
  for (const key of permissionKeys) {
    const p = await db.permission.upsert({
      where: { key },
      update: {},
      create: { key, labelBn: key, labelEn: key },
    });
    permissionIds[key] = p.id;
  }
  const moderator = await db.dynamicRole.upsert({
    where: { key: "moderator" },
    update: {},
    create: {
      key: "moderator",
      labelBn: "মডারেটর",
      labelEn: "Moderator",
      isSystem: true,
    },
  });
  for (const key of ["admin.review", "admin.reports", "admin.users"] as const) {
    await db.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: moderator.id, permissionId: permissionIds[key] } },
      update: {},
      create: { roleId: moderator.id, permissionId: permissionIds[key] },
    });
  }

  console.log("Seed done: categories, Mymensingh addresses, limits, modules, site settings, permissions, moderator role.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
