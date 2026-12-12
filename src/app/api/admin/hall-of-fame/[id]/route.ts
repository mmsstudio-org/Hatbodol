// HatBodol — admin actions on one Hall of Fame item.
// GET /api/admin/hall-of-fame/[id] — one item (for the editor).
// PATCH — full edit, or { isPublished } visibility toggle, or
//   { action: "move", direction: "up" | "down" } manual reorder
//   (swaps sortOrder with the neighbour in manual order).
// DELETE — hard delete behind the 2FA window; the photo file is
//   removed from the storage it lives on. The audit entry stays.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { deleteObject, deleteObjectByUrl } from "@/lib/storage";
import {
  parseHallOfFameBody,
  toAdminHallOfFameItem,
  type HallOfFameRow,
} from "@/lib/hall-of-fame";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

async function load(id: string) {
  return (await db.hallOfFameItem.findUnique({
    where: { id },
  })) as HallOfFameRow | null;
}

async function audit(
  actorId: string,
  action: string,
  item: HallOfFameRow,
) {
  await db.auditLog.create({
    data: {
      actorId,
      action,
      entityType: "HallOfFameItem",
      entityId: item.id,
      details: { type: item.type, titleBn: item.titleBn },
    },
  });
}

/** Best-effort photo cleanup from its own provider. */
async function deletePhoto(item: HallOfFameRow) {
  if (item.photoStorageKey) {
    await deleteObject(item.photoStorageKey, item.photoProviderId).catch(
      () => undefined,
    );
  } else if (item.photoUrl) {
    await deleteObjectByUrl(item.photoUrl, item.photoProviderId).catch(
      () => undefined,
    );
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.hall_of_fame" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const item = await load(id);
  if (!item) return err("item not found", 404);
  return Response.json({ item: toAdminHallOfFameItem(item) });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.hall_of_fame" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const item = await load(id);
  if (!item) return err("item not found", 404);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const actorId = gate.session.user.id;

  // Manual reorder: swap sortOrder with the neighbour.
  if (body.action === "move") {
    const direction = body.direction === "down" ? "down" : "up";
    const neighbour = (await db.hallOfFameItem.findFirst({
      where:
        direction === "up"
          ? { sortOrder: { lt: item.sortOrder } }
          : { sortOrder: { gt: item.sortOrder } },
      orderBy: { sortOrder: direction === "up" ? "desc" : "asc" },
    })) as HallOfFameRow | null;
    if (!neighbour) {
      return Response.json({ ok: true, item: toAdminHallOfFameItem(item) });
    }
    await db.$transaction([
      db.hallOfFameItem.update({
        where: { id: item.id },
        data: { sortOrder: neighbour.sortOrder },
      }),
      db.hallOfFameItem.update({
        where: { id: neighbour.id },
        data: { sortOrder: item.sortOrder },
      }),
    ]);
    const moved = await load(id);
    if (moved) await audit(actorId, "hall_of_fame.move", moved);
    return Response.json({
      ok: true,
      item: moved ? toAdminHallOfFameItem(moved) : null,
    });
  }

  // Visibility toggle only.
  if (
    typeof body.isPublished === "boolean" &&
    body.titleBn === undefined &&
    body.type === undefined
  ) {
    const updated = (await db.hallOfFameItem.update({
      where: { id },
      data: { isPublished: body.isPublished },
    })) as HallOfFameRow;
    await audit(
      actorId,
      body.isPublished ? "hall_of_fame.publish" : "hall_of_fame.hide",
      updated,
    );
    return Response.json({ ok: true, item: toAdminHallOfFameItem(updated) });
  }

  // Full edit from the admin form.
  const parsed = parseHallOfFameBody(body);
  if ("error" in parsed) return err(parsed.error, 400);
  const oldPhoto =
    item.photoUrl && item.photoUrl !== parsed.data.photoUrl ? item : null;
  const updated = (await db.hallOfFameItem.update({
    where: { id },
    data: {
      ...parsed.data,
      descriptionBn: parsed.data.descriptionBn as never,
      descriptionEn: parsed.data.descriptionEn as never,
    },
  })) as HallOfFameRow;
  if (oldPhoto) await deletePhoto(oldPhoto);
  await audit(actorId, "hall_of_fame.update", updated);
  return Response.json({ ok: true, item: toAdminHallOfFameItem(updated) });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.hall_of_fame" });
  if (!gate.ok) return gate.response;
  const blocked = await sensitiveGate(gate.session.user.id);
  if (blocked) return blocked;
  const { id } = await params;
  const item = await load(id);
  if (!item) return err("item not found", 404);
  await db.hallOfFameItem.delete({ where: { id } });
  await deletePhoto(item);
  await audit(gate.session.user.id, "hall_of_fame.delete", item);
  return Response.json({ ok: true });
}
