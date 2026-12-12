// HatBodol — limit config.
// GET /api/admin/limits — all LimitConfig rows plus the trusted
//   threshold (parsed from the promotionRule, e.g. "2 confirmed
//   deals"). PATCH { rows: [{ key, newUserValue, trustedUserValue }],
//   trustedDeals } — Admin / Super Admin, audit-logged.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";

export function parseTrustedDeals(promotionRule: string | null): number {
  const m = (promotionRule ?? "").match(/(\d+)/);
  return m ? Number(m[1]) : 2;
}

export async function GET() {
  const gate = await adminSession({ permission: "admin.limits" });
  if (!gate.ok) return gate.response;
  const rows = await db.limitConfig.findMany({ orderBy: { key: "asc" } });
  const typed = rows as {
    key: string;
    labelBn: string;
    labelEn: string;
    newUserValue: number;
    trustedUserValue: number;
    promotionRule: string | null;
  }[];
  const active = typed.find((r) => r.key === "active_listings");
  return Response.json({
    rows: typed.map((r) => ({
      key: r.key,
      labelBn: r.labelBn,
      labelEn: r.labelEn,
      newUserValue: r.newUserValue,
      trustedUserValue: r.trustedUserValue,
    })),
    trustedDeals: parseTrustedDeals(active?.promotionRule ?? null),
  });
}

export async function PATCH(request: Request) {
  const gate = await adminSession({ permission: "admin.limits" });
  if (!gate.ok) return gate.response;
  let body: {
    rows?: unknown;
    trustedDeals?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!Array.isArray(body.rows) || body.rows.length === 0) {
    return Response.json({ error: "rows array is required" }, { status: 400 });
  }
  const trustedDeals =
    typeof body.trustedDeals === "number" &&
    Number.isInteger(body.trustedDeals) &&
    body.trustedDeals >= 0 &&
    body.trustedDeals <= 100
      ? body.trustedDeals
      : null;
  const updates: { key: string; newUserValue: number; trustedUserValue: number }[] = [];
  for (const row of body.rows as unknown[]) {
    const r = row as { key?: unknown; newUserValue?: unknown; trustedUserValue?: unknown };
    if (typeof r.key !== "string") {
      return Response.json({ error: "each row needs a key" }, { status: 400 });
    }
    const n = Number(r.newUserValue);
    const t = Number(r.trustedUserValue);
    if (
      !Number.isInteger(n) || !Number.isInteger(t) || n < 0 || t < 0 ||
      n > 10000 || t > 10000
    ) {
      return Response.json(
        { error: `invalid values for ${r.key}` },
        { status: 400 },
      );
    }
    updates.push({ key: r.key, newUserValue: n, trustedUserValue: t });
  }
  for (const u of updates) {
    await db.limitConfig.updateMany({
      where: { key: u.key },
      data: {
        newUserValue: u.newUserValue,
        trustedUserValue: u.trustedUserValue,
        ...(trustedDeals !== null
          ? { promotionRule: `${trustedDeals} confirmed deals` }
          : {}),
      },
    });
  }
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "limit.change",
      entityType: "LimitConfig",
      entityId: null,
      details: { rows: updates, trustedDeals },
    },
  });
  return Response.json({ ok: true });
}
