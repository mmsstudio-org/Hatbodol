// HatBadal — seed. Run with `npm run db:seed` after `prisma generate`
// and after the database exists (Neon, separate HatBadal database).
// Idempotent: every write is an upsert, safe to re-run.
// Seeds: categories, the Bangladesh address tree from
// prisma/seed-data/bangladeshLocationsData.ts down to Upazila (8 divisions,
// 64 districts, 534 upazilas) plus manual areas, limits, module flags
// (Books locked ON, everything else OFF), and default Site Settings.
// Locations are managed from Admin > Areas after seeding. Every
// address node seeds INACTIVE by default (user decision, 9 Dec 2026);
// an admin turns ON only the areas where the service launches.

import db from "../src/lib/db";
import { isSecretKey } from "../src/app/api/admin/settings/keys";
import { BANGLADESH_LOCATIONS_DATA } from "./seed-data/bangladeshLocationsData";
import {
  DEFAULT_BASIC_SETTINGS,
  DEFAULT_TECHNICAL_SETTINGS,
} from "../src/lib/site-settings";
import {
  DEFAULT_TUTOR_PACKAGES,
  planDefaultPackageCleanup,
  type TutorPackageRowLite,
} from "../src/lib/tutors-shared";

async function seedAddresses() {
  // Locations come from prisma/seed-data/bangladeshLocationsData.ts, but ONLY
  // down to Upazila: Division > District > Upazila. Post offices are
  // NOT seeded (user decision, 9 Dec 2026): the level after Upazila
  // is Area, and areas are defined manually — here the 7 launch
  // areas of Mymensingh Sadar from the design prompt, later from
  // Admin > Areas or the MCP tools. Every level is seeded in
  // alphabetical order (nameEn), and sortOrder stores that order so
  // every list shows A-Z.
  const byNameEn = <T extends { name: string }>(rows: T[]) =>
    [...rows].sort((a, b) => a.name.localeCompare(b.name));
  let count = 0;
  for (const [di, div] of byNameEn(BANGLADESH_LOCATIONS_DATA).entries()) {
    const division = await db.addressNode.upsert({
      where: { slug: div.id },
      update: { nameBn: div.nameBn, nameEn: div.name, sortOrder: di },
      create: {
        level: "DIVISION",
        nameBn: div.nameBn,
        nameEn: div.name,
        slug: div.id,
        isEnabled: false,
        sortOrder: di,
      },
    });
    count++;
    for (const [dii, dist] of byNameEn(div.districts).entries()) {
      const district = await db.addressNode.upsert({
        where: { slug: dist.id },
        update: { nameBn: dist.nameBn, nameEn: dist.name, sortOrder: dii },
        create: {
          level: "DISTRICT",
          nameBn: dist.nameBn,
          nameEn: dist.name,
          slug: dist.id,
          parentId: division.id,
          isEnabled: false,
          sortOrder: dii,
        },
      });
      count++;
      for (const [ui, up] of byNameEn(dist.upazilas).entries()) {
        await db.addressNode.upsert({
          where: { slug: up.id },
          update: { nameBn: up.nameBn, nameEn: up.name, sortOrder: ui },
          create: {
            level: "UPAZILA",
            nameBn: up.nameBn,
            nameEn: up.name,
            slug: up.id,
            parentId: district.id,
            isEnabled: false,
            sortOrder: ui,
          },
        });
        count++;
      }
    }
  }
  // Manual launch areas (Mymensingh Sadar, Mymensingh District).
  const sadar = await db.addressNode.findUnique({
    where: { slug: "mymensingh_sadar" },
    select: { id: true },
  });
  if (sadar) {
    const manualAreas = [
      ["bau-campus", "বাউ ক্যাম্পাস", "BAU Campus"],
      ["charpara", "চরপাড়া", "Charpara"],
      ["ganginarpar", "গাঙ্গিনারপাড়", "Ganginarpar"],
      ["kachijhuli", "কাচিঝুলি", "Kachijhuli"],
      ["maskanda", "মাসকান্দা", "Maskanda"],
      ["medical-college", "মেডিকেল কলেজ", "Medical College"],
      ["town-hall", "টাউন হল", "Town Hall"],
    ] as const;
    for (const [i, [slug, bn, en]] of manualAreas.entries()) {
      await db.addressNode.upsert({
        where: { slug },
        update: { nameBn: bn, nameEn: en, sortOrder: i },
        create: {
          level: "AREA",
          nameBn: bn,
          nameEn: en,
          slug,
          parentId: sadar.id,
          isEnabled: false,
          sortOrder: i,
        },
      });
      count++;
    }
  }
  // Repair existing choices: an enabled area must be publicly
  // visible, so enable its ancestor chain. This preserves the
  // admin's enabled area instead of leaving it hidden by a parent.
  const allNodes = (await db.addressNode.findMany({
    select: { id: true, parentId: true, isEnabled: true },
  })) as { id: string; parentId: string | null; isEnabled: boolean }[];
  const byId = new Map(allNodes.map((n) => [n.id, n]));
  const ancestorIds = new Set<string>();
  for (const node of allNodes) {
    if (!node.isEnabled) continue;
    let parentId = node.parentId;
    while (parentId) {
      const parent = byId.get(parentId);
      if (!parent) break;
      if (!parent.isEnabled) ancestorIds.add(parent.id);
      parentId = parent.parentId;
    }
  }
  if (ancestorIds.size > 0) {
    await db.addressNode.updateMany({
      where: { id: { in: [...ancestorIds] } },
      data: { isEnabled: true },
    });
  }
  return count;
}

/** Tutor fee packages: remove duplicate shipped defaults, then
 *  upsert each default by its stable key. Safe to re-run.
 *  The keeper keeps its admin-edited name/price/active state
 *  (upsert update is empty); free grants pointing at a
 *  duplicate are reassigned to the keeper before deletion.
 *  TutorPayment rows store packageDays only, so no payment
 *  reference can break. Admin-made packages are untouched. */
async function seedTutorPackages() {
  const rows = (await db.tutorFeePackage.findMany({
    select: {
      id: true,
      key: true,
      days: true,
      nameBn: true,
      nameEn: true,
      createdAt: true,
      _count: { select: { freeGrants: true } },
    },
  })) as unknown as (Omit<TutorPackageRowLite, "grantCount"> & {
    _count: { freeGrants: number };
  })[];
  const lite: TutorPackageRowLite[] = rows.map((r) => ({
    id: r.id,
    key: r.key ?? null,
    days: r.days,
    nameBn: r.nameBn,
    nameEn: r.nameEn,
    createdAt: r.createdAt,
    grantCount: r._count.freeGrants,
  }));
  let removed = 0;
  for (const step of planDefaultPackageCleanup(lite)) {
    if (step.duplicateIds.length > 0) {
      await db.tutorFreeGrant.updateMany({
        where: { packageId: { in: step.duplicateIds } },
        data: { packageId: step.keeperId },
      });
      const deleted = await db.tutorFeePackage.deleteMany({
        where: { id: { in: step.duplicateIds } },
      });
      removed += deleted.count;
    }
    // Assign the stable key to the keeper (older rows have none).
    await db.tutorFeePackage.updateMany({
      where: { id: step.keeperId, key: null },
      data: { key: step.key },
    });
  }
  for (const p of DEFAULT_TUTOR_PACKAGES) {
    await db.tutorFeePackage.upsert({
      where: { key: p.key as string },
      update: {},
      create: {
        key: p.key,
        nameBn: p.nameBn ?? `${p.days} days`,
        nameEn: p.nameEn ?? `${p.days} days`,
        days: p.days,
        price: p.price,
        isActive: true,
        sortOrder: p.sortOrder ?? 0,
      },
    });
  }
  return removed;
}

async function main() {
  // Categories (books launch module)
  const categories = [
    ["ssc", "এসএসসি", "SSC"],
    ["hsc", "HSC", "HSC"],
    ["admission", "ভর্তি পরীক্ষা", "Admission"],
    ["university", "বিশ্ববিদ্যালয়", "University"],
    ["bcs", "বিসিএস ও জব প্রস্তুতি", "BCS & Job Prep"],
    ["fiction", "গল্প-উপন্যাস", "Fiction"],
    // Phase 4: fallback category for non-book module listings
    // (mess seats, household items, bundles, giveaways, swaps).
    ["general", "সাধারণ", "General"],
  ] as const;
  for (const [i, [key, bn, en]] of categories.entries()) {
    await db.category.upsert({
      where: { key },
      update: { labelBn: bn, labelEn: en, sortOrder: i },
      create: { key, labelBn: bn, labelEn: en, sortOrder: i },
    });
  }

// Address tree: the full Bangladesh dataset from
// prisma/seed-data/bangladeshLocationsData.ts, seeded only to Upazila level
// (8 divisions, 64 districts, 534 upazilas = 606 nodes), plus the
// manually defined launch areas. The file's `allowed` field is
// ignored on purpose: every node seeds INACTIVE (user decision,
// 9 Dec 2026) and an admin turns areas ON where the service launches.
// Idempotent upserts by slug (= the file's id), safe to re-run.
  const addressCount = await seedAddresses();

  // Limits (from the design prompt)
  const limits = [
    ["active_listings", "সক্রিয় লিস্টিং", "Active listings", 5, 20, "2 confirmed deals"],
    ["weekly_posts", "সাপ্তাহিক পোস্ট", "Weekly posts", 5, 15, "2 confirmed deals"],
    ["daily_proposals", "দৈনিক প্রস্তাব", "Daily proposals", 10, 30, "2 confirmed deals"],
    ["active_proposals", "সক্রিয় প্রস্তাব", "Active proposals", 10, 30, "2 confirmed deals"],
    ["photos_per_listing", "প্রতি লিস্টিংয়ে ছবি", "Photos per listing", 4, 4, null],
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
    ["tutors", "টিউটর", "Tutors", false, false],
    ["new_books", "নতুন বই", "New Books", false, false],
    ["mess_seats", "মেস সিট", "Mess Seats", false, false],
    ["household_items", "গৃহস্থালি জিনিস", "Household Items", false, false],
    ["giveaway", "ফ্রি দিচ্ছি", "Giveaway", false, false],
    ["book_swap", "বই অদলবদল", "Book Swap", false, false],
    ["mess_leaving_bundle", "মেস ছাড়ছি", "Mess Leaving Bundle", false, false],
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
        isSecret: isSecretKey(key),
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
    "admin.blog",
    "admin.gallery",
    "admin.tutors",
    "admin.new_books",
    "admin.donations",
    "admin.limits",
    "admin.modules",
    "admin.areas",
    "admin.audit",
    "admin.notifications",
    "documentation.view",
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

  const duplicatePackagesRemoved = await seedTutorPackages();

  console.log(`Seed done: categories, ${addressCount} address nodes, limits, modules, site settings, permissions, moderator role, tutor packages (${duplicatePackagesRemoved} duplicate default package(s) removed).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
