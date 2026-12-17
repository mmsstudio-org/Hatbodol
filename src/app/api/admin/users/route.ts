// HatBadal — admin user list.
// GET /api/admin/users?q=&filter=all|phone_verified|phone_unverified|suspended|admin&page=1
//   Admin / Super Admin. Search covers name, email and phone.

import { adminSession, pageParams } from "@/lib/admin-guard";
import { locationParts, type AreaChainNode } from "@/lib/location-display";
import { searchUsers, type UserFilter } from "@/lib/users";
import { isTrustedSeller } from "@/lib/trust";
import db from "@/lib/db";
import { effectiveFullName } from "@/lib/display-name";
import { isEnvSuperAdminEmail } from "@/lib/super-admin";

const FILTERS: UserFilter[] = [
  "all",
  "phone_verified",
  "phone_unverified",
  "suspended",
  "admin",
];

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.users" });
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const { page, perPage } = pageParams(request, 10);
  const q = (searchParams.get("q") ?? "").trim();
  const rawFilter = (searchParams.get("filter") ?? "all").trim();
  const filter: UserFilter = (
    FILTERS as string[]
  ).includes(rawFilter)
    ? (rawFilter as UserFilter)
    : "all";
  const { items, total, totalPages } = await searchUsers(q, page, perPage, filter);
  const ids = (items as { id: string }[]).map((u) => u.id);
  const soldRows = ids.length
    ? await db.listing.groupBy({
        by: ["sellerId"],
        where: { sellerId: { in: ids }, status: "SOLD" },
        _count: { _all: true },
      })
    : [];
  const soldBy = new Map(
    (
      soldRows as { sellerId: string; _count: { _all: number } }[]
    ).map((r) => [r.sellerId, r._count._all]),
  );
  return Response.json({
    items: (
      items as {
        id: string;
        name: string | null;
        firstName: string | null;
        displayName: string | null;
        image: string | null;
        email: string | null;
        phone: string | null;
        phoneVerifiedAt: Date | null;
        totpEnabled: boolean;
        role: string;
        confirmedDeals: number;
        suspended: boolean;
        suspendedReason: string | null;
        suspendedAt: Date | null;
        areaId: string | null;
        createdAt: Date;
        area: AreaChainNode | null;
        _count: { listings: number; proposals: number };
      }[]
    ).map((u) => ({
      id: u.id,
      name: effectiveFullName(u) || u.email || "",
      googleName: u.name,
      displayName: u.displayName,
      image: u.image,
      email: u.email,
      phone: u.phone,
      phoneVerified: Boolean(u.phoneVerifiedAt),
      totpEnabled: Boolean(u.totpEnabled),
      role: u.role,
      // Boolean only: the env email itself never leaves the server.
      isEnvSuperAdmin: isEnvSuperAdminEmail(u.email),
      confirmedDeals: u.confirmedDeals,
      trusted: isTrustedSeller(u),
      suspended: u.suspended,
      suspendedReason: u.suspendedReason,
      suspendedAt: u.suspendedAt?.toISOString() ?? null,
      areaId: u.areaId,
      soldCount: soldBy.get(u.id) ?? 0,
      createdAt: u.createdAt.toISOString(),
      areaBn: u.area?.nameBn ?? null,
      areaEn: u.area?.nameEn ?? null,
      upazilaBn: locationParts(u.area)?.upazilaBn ?? null,
      upazilaEn: locationParts(u.area)?.upazilaEn ?? null,
      districtBn: locationParts(u.area)?.districtBn ?? null,
      districtEn: locationParts(u.area)?.districtEn ?? null,
      postsCount: u._count.listings,
      proposalsCount: u._count.proposals,
    })),
    total,
    page,
    perPage,
    totalPages,
  });
}
