// HatBadal — own profile.
// GET /api/profile — signed in. Real user row, deal stats, favourites
// count (the list lives on /favorites), weekly posts left, notification preferences and
// the saved area with its ancestor path (so the profile settings
// picker can preselect it instead of auto-selecting something else).
// PATCH /api/profile { notifyProposal?, notifyReserve?, notifyReport?,
//   displayName? } — persist notification preferences and/or the
//   edited display name (null or empty resets to the Google name).
//   Name changes have an admin-set cooldown
//   (profile_change_cooldown_days, default 7, 0 = off); first edit
//   is free, then 403 with nextAllowedAt until the period passes.
// DELETE /api/profile { confirmText: "DELETE", totpCode? } — soft
// delete: marks deletion pending for the admin grace days, then the
// cleanup cron purges for real. Listings, proposals and reports have no cascade in the
// schema, so they are removed explicitly in one transaction; the
// rest (accounts, sessions, favourites, notifications, push tokens,
// phone verifications, roles, blocks, waitlists) cascade from User,
// and donations, audit logs and site settings keep their rows with
// the user reference nulled. A Super Admin cannot delete their own
// account here, and an account that authored blog posts must have
// those reassigned or removed first, so published content is never
// silently destroyed.

import { guardJsonMutation } from "@/lib/request-guard";
import { locationParts } from "@/lib/location-display";
import { auth } from "@/auth";
import db from "@/lib/db";
import { getMyProfile } from "@/lib/users";
import { getWeeklyPostsLeft } from "@/lib/limits";
import {
  DISPLAY_NAME_ERRORS,
  effectiveFullName,
  firstTokenOf,
  nextAllowedChangeAt,
  validateDisplayName,
} from "@/lib/display-name";
import {
  getProfileChangeCooldownDays,
  isPhoneVerificationRequired,
} from "@/lib/site-settings";
import { isEnvSuperAdminEmail } from "@/lib/super-admin";
import {
  deletionDueAt,
  getAccountDeletionGraceDays,
  purgeUserAccount,
  requestAccountDeletion,
} from "@/lib/account-deletion";
import { decryptTotpSecret, verifyTotpCode } from "@/lib/totp";

interface AreaNodeRow {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  level: string;
  parent: AreaNodeRow | null;
}

export async function GET(request: Request) {
  void new URL(request.url).searchParams.get("all");
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const profile = await getMyProfile(session.user.id);
  if (!profile) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  const [posts, extra, activeListings] = await Promise.all([
    getWeeklyPostsLeft(session.user.id),
    db.user.findUnique({
      where: { id: session.user.id },
      select: {
        emailVerified: true,
        notifyProposal: true,
        notifyReserve: true,
        notifyReport: true,
        notifyEmail: true,
        area: {
          select: {
            id: true,
            slug: true,
            nameBn: true,
            nameEn: true,
            level: true,
            parent: {
              select: {
                id: true,
                slug: true,
                nameBn: true,
                nameEn: true,
                level: true,
                parent: {
                  select: {
                    id: true,
                    slug: true,
                    nameBn: true,
                    nameEn: true,
                    level: true,
                    parent: {
                      select: {
                        id: true,
                        slug: true,
                        nameBn: true,
                        nameEn: true,
                        level: true,
                        parent: {
                          select: {
                            id: true,
                            slug: true,
                            nameBn: true,
                            nameEn: true,
                            level: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
    db.listing.count({
      where: { sellerId: session.user.id, status: "ACTIVE" },
    }),
  ]);
  const u = profile.user as {
    id: string;
    name: string | null;
    firstName: string | null;
    displayName: string | null;
    nameChangedAt: Date | null;
    areaChangedAt: Date | null;
    email: string | null;
    image: string | null;
    phone: string | null;
    phoneVerifiedAt: Date | null;
    role: string;
    supporter: boolean;
    confirmedDeals: number;
    createdAt: Date;
    suspended: boolean;
    suspendedReason: string | null;
    suspendedAt: Date | null;
    area: { nameBn: string; nameEn: string } | null;
  };
  const e = extra as {
    emailVerified: Date | null;
    notifyProposal: boolean;
    notifyReserve: boolean;
    notifyReport: boolean;
    notifyEmail: boolean;
    area: AreaNodeRow | null;
  } | null;
  // Ancestor ids from division down to the saved area.
  const areaPath: string[] = [];
  for (let node = e?.area ?? null; node; node = node.parent) {
    areaPath.unshift(node.id);
  }
  const cooldownDays = await getProfileChangeCooldownDays();
  const nameNext = nextAllowedChangeAt(u.nameChangedAt, cooldownDays);
  const areaNext = nextAllowedChangeAt(u.areaChangedAt, cooldownDays);
  return Response.json({
    user: {
      id: u.id,
      name: effectiveFullName(u),
      googleName: u.name,
      displayName: u.displayName,
      firstName: firstTokenOf(effectiveFullName(u)) ?? u.firstName,
      email: u.email,
      emailVerified: Boolean(e?.emailVerified),
      image: u.image,
      phone: u.phone,
      phoneVerified: Boolean(u.phoneVerifiedAt),
      phoneVerificationRequired: await isPhoneVerificationRequired(),
      role: u.role,
      supporter: u.supporter,
      confirmedDeals: u.confirmedDeals,
      createdAt: u.createdAt.toISOString(),
      areaBn: u.area?.nameBn ?? null,
      areaEn: u.area?.nameEn ?? null,
      upazilaBn: locationParts(e?.area)?.upazilaBn ?? null,
      upazilaEn: locationParts(e?.area)?.upazilaEn ?? null,
      districtBn: locationParts(e?.area)?.districtBn ?? null,
      districtEn: locationParts(e?.area)?.districtEn ?? null,
      areaSlug: e?.area?.slug ?? null,
      areaPath,
      nameChangedAt: u.nameChangedAt?.toISOString() ?? null,
      areaChangedAt: u.areaChangedAt?.toISOString() ?? null,
      cooldownDays,
      nameNextAllowedAt: nameNext?.toISOString() ?? null,
      areaNextAllowedAt: areaNext?.toISOString() ?? null,
      suspended: u.suspended,
      suspendedReason: u.suspendedReason,
      suspendedAt: u.suspendedAt?.toISOString() ?? null,
    },
    stats: {
      activeListings,
      confirmedDeals: u.confirmedDeals,
      sold: profile.sold,
      bought: profile.bought,
    },
    notify: {
      proposal: e?.notifyProposal ?? true,
      reserve: e?.notifyReserve ?? true,
      report: e?.notifyReport ?? false,
      email: e?.notifyEmail ?? true,
    },
    weeklyPosts: posts,
    favoritesTotal: profile.favoritesTotal,
  });
}

const NOTIFY_FIELDS = {
  proposal: "notifyProposal",
  reserve: "notifyReserve",
  report: "notifyReport",
  email: "notifyEmail",
} as const;

export async function PATCH(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if ("displayName" in body) {
    const raw = body.displayName;
    if (raw !== null && typeof raw !== "string") {
      return Response.json({ error: "displayName must be text" }, { status: 400 });
    }
    const current = (await db.user.findUnique({
      where: { id: session.user.id },
      select: { displayName: true, nameChangedAt: true, name: true },
    })) as {
      displayName: string | null;
      nameChangedAt: Date | null;
      name: string | null;
    } | null;
    if (!current) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }
    let nextName: string | null = null;
    if (typeof raw === "string" && raw.trim() !== "") {
      const valid = validateDisplayName(raw);
      if (!valid.ok) {
        const [bn, en] = DISPLAY_NAME_ERRORS[valid.error];
        return Response.json(
          { error: `${bn} / ${en}`, code: valid.error },
          { status: 400 },
        );
      }
      nextName = valid.name;
    }
    if (nextName === current.displayName) {
      return Response.json({ ok: true, displayName: nextName, unchanged: true });
    }
    const cooldownDays = await getProfileChangeCooldownDays();
    const nextAllowed = nextAllowedChangeAt(
      current.nameChangedAt,
      cooldownDays,
    );
    if (nextAllowed) {
      return Response.json(
        {
          error:
            "নাম আবার বদলাতে আরও কিছুদিন অপেক্ষা করতে হবে। / You must wait before changing your name again.",
          code: "name_cooldown",
          nextAllowedAt: nextAllowed.toISOString(),
        },
        { status: 403 },
      );
    }
    await db.user.update({
      where: { id: session.user.id },
      data: { displayName: nextName, nameChangedAt: new Date() },
    });
    await db.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "profile.display_name",
        entityType: "User",
        entityId: session.user.id,
        details: { reset: nextName === null },
      },
    });
    return Response.json({ ok: true, displayName: nextName });
  }
  const data: Record<string, boolean> = {};
  for (const [key, field] of Object.entries(NOTIFY_FIELDS)) {
    if (key in body) {
      if (typeof body[key] !== "boolean") {
        return Response.json(
          { error: `${key} must be a boolean` },
          { status: 400 },
        );
      }
      data[field] = body[key] as boolean;
    }
  }
  if (Object.keys(data).length === 0) {
    return Response.json({ error: "Nothing to update" }, { status: 400 });
  }
  const updated = (await db.user.update({
    where: { id: session.user.id },
    data,
    select: {
      notifyProposal: true,
      notifyReserve: true,
      notifyReport: true,
      notifyEmail: true,
    },
  })) as {
    notifyProposal: boolean;
    notifyReserve: boolean;
    notifyReport: boolean;
    notifyEmail: boolean;
  };
  return Response.json({
    notify: {
      proposal: updated.notifyProposal,
      reserve: updated.notifyReserve,
      report: updated.notifyReport,
      email: updated.notifyEmail,
    },
  });
}

export async function DELETE(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { confirmText?: unknown; totpCode?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }
  if (body.confirmText !== "DELETE") {
    return Response.json(
      { error: "Type DELETE to confirm", code: "confirm_text_required" },
      { status: 400 },
    );
  }
  const userId = session.user.id;
  const user = (await db.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      email: true,
      totpEnabled: true,
      totpSecret: true,
      totpVerifiedAt: true,
      deletionRequestedAt: true,
      _count: { select: { blogPosts: true } },
    },
  })) as {
    role: string;
    email?: string | null;
    totpEnabled: boolean;
    totpSecret: string | null;
    totpVerifiedAt: Date | null;
    deletionRequestedAt: Date | null;
    _count: { blogPosts: number };
  } | null;
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  if (user.role === "SUPER_ADMIN" || isEnvSuperAdminEmail(user.email)) {
    return Response.json(
      { error: "Super Admin accounts cannot be deleted here", code: "super_admin" },
      { status: 409 },
    );
  }
  if (user._count.blogPosts > 0) {
    return Response.json(
      { error: "Account has blog posts", code: "has_blog_posts" },
      { status: 409 },
    );
  }
  // 2FA enrolled: a fresh TOTP code is required on top of typing DELETE.
  if (user.totpEnabled) {
    const secret = decryptTotpSecret({
      id: userId,
      email: user.email ?? null,
      role: user.role,
      totpSecret: user.totpSecret,
      totpEnabled: user.totpEnabled,
      totpVerifiedAt: user.totpVerifiedAt,
    });
    const code = typeof body.totpCode === "string" ? body.totpCode : "";
    if (!secret || !verifyTotpCode(secret, code)) {
      return Response.json(
        { error: "Valid 2FA code required", code: "totp_required" },
        { status: 403 },
      );
    }
  }
  const graceDays = await getAccountDeletionGraceDays();
  if (graceDays === 0) {
    await purgeUserAccount(userId);
    return Response.json({ ok: true, purged: true, graceDays });
  }
  const requestedAt = user.deletionRequestedAt ?? (await requestAccountDeletion(userId));
  return Response.json({
    ok: true,
    purged: false,
    graceDays,
    deletionRequestedAt: requestedAt.toISOString(),
    purgeAt: deletionDueAt(requestedAt, graceDays).toISOString(),
  });
}
