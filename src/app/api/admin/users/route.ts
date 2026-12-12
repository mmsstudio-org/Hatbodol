// HatBodol — admin user list.
// GET /api/admin/users?q=&filter=all|l0|l1|l2|suspended|admin&page=1
//   Admin / Super Admin. Search covers name, email and phone.

import { adminSession, pageParams } from "@/lib/admin-guard";
import { searchUsers, type UserFilter } from "@/lib/users";

const FILTERS: UserFilter[] = ["all", "l0", "l1", "l2", "suspended", "admin"];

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
  return Response.json({
    items: (
      items as {
        id: string;
        name: string | null;
        firstName: string | null;
        email: string | null;
        phone: string | null;
        phoneVerifiedAt: Date | null;
        role: string;
        verificationLevel: string;
        confirmedDeals: number;
        suspended: boolean;
        createdAt: Date;
        area: { nameBn: string; nameEn: string } | null;
        _count: { listings: number; proposals: number };
      }[]
    ).map((u) => ({
      id: u.id,
      name: u.firstName || u.name || u.email || "",
      email: u.email,
      phone: u.phone,
      phoneVerified: Boolean(u.phoneVerifiedAt),
      role: u.role,
      verificationLevel: u.verificationLevel,
      confirmedDeals: u.confirmedDeals,
      suspended: u.suspended,
      createdAt: u.createdAt.toISOString(),
      areaBn: u.area?.nameBn ?? null,
      areaEn: u.area?.nameEn ?? null,
      postsCount: u._count.listings,
      proposalsCount: u._count.proposals,
    })),
    total,
    page,
    perPage,
    totalPages,
  });
}
