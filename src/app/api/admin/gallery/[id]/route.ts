// HatBadal — admin actions on one Gallery item.
// GET /api/admin/gallery/[id] — one item (for the editor).
// PATCH — full edit, or { isPublished } visibility toggle, or
//   { action: "move", direction: "up" | "down" } manual reorder
//   (swaps sortOrder with the neighbour in manual order).
// DELETE — hard delete behind the 2FA window; the photo file is
//   removed from the storage it lives on. The audit entry stays.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import {
  deleteObject,
  deleteObjectByUrl,
  markStoredFilesAttached,
} from "@/lib/storage";
import {
  parseGalleryBody,
  toAdminGalleryItem,
  type GalleryRow,
} from "@/lib/gallery";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

async function load(id: string) {
  return (await db.galleryItem.findUnique({
    where: { id },
  })) as GalleryRow | null;
}

async function audit(
  actorId: string,
  action: string,
  item: GalleryRow,
) {
  await db.auditLog.create({
    data: {
      actorId,
      action,
      entityType: "GalleryItem",
      entityId: item.id,
      details: { type: item.type, titleBn: item.titleBn },
    },
  });
}

/** Best-effort photo cleanup from its own provider. */
async function deletePhoto(item: GalleryRow) {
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
  const gate = await adminSession({ permission: "admin.gallery" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  const item = await load(id);
  if (!item) return err("item not found", 404);
  return Response.json({ item: toAdminGalleryItem(item) });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.gallery" });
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
    const neighbour = (await db.galleryItem.findFirst({
      where:
        direction === "up"
          ? { sortOrder: { lt: item.sortOrder } }
          : { sortOrder: { gt: item.sortOrder } },
      orderBy: { sortOrder: direction === "up" ? "desc" : "asc" },
    })) as GalleryRow | null;
    if (!neighbour) {
      return Response.json({ ok: true, item: toAdminGalleryItem(item) });
    }
    await db.$transaction([
      db.galleryItem.update({
        where: { id: item.id },
        data: { sortOrder: neighbour.sortOrder },
      }),
      db.galleryItem.update({
        where: { id: neighbour.id },
        data: { sortOrder: item.sortOrder },
      }),
    ]);
    const moved = await load(id);
    if (moved) await audit(actorId, "gallery.move", moved);
    return Response.json({
      ok: true,
      item: moved ? toAdminGalleryItem(moved) : null,
    });
  }

  // Visibility toggle only.
  if (
    typeof body.isPublished === "boolean" &&
    body.titleBn === undefined &&
    body.type === undefined
  ) {
    const updated = (await db.galleryItem.update({
      where: { id },
      data: { isPublished: body.isPublished },
    })) as GalleryRow;
    await audit(
      actorId,
      body.isPublished ? "gallery.publish" : "gallery.hide",
      updated,
    );
    return Response.json({ ok: true, item: toAdminGalleryItem(updated) });
  }

  // Full edit from the admin form.
  const parsed = parseGalleryBody(body);
  if ("error" in parsed) return err(parsed.error, 400);
  const oldPhoto =
    item.photoUrl && item.photoUrl !== parsed.data.photoUrl ? item : null;
  const updated = (await db.galleryItem.update({
    where: { id },
    data: {
      ...parsed.data,
      descriptionBn: parsed.data.descriptionBn as never,
      descriptionEn: parsed.data.descriptionEn as never,
    },
  })) as GalleryRow;
  // Orphan tracking: saved photo + inline description images
  // attach before the replaced photo file is removed.
  await markStoredFilesAttached({
    keys: [updated.photoStorageKey],
    urls: [updated.photoUrl],
    content: [updated.descriptionBn, updated.descriptionEn],
    attachedType: "GalleryItem",
    attachedId: updated.id,
  });
  if (oldPhoto) await deletePhoto(oldPhoto);
  await audit(actorId, "gallery.update", updated);
  return Response.json({ ok: true, item: toAdminGalleryItem(updated) });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.gallery" });
  if (!gate.ok) return gate.response;
  const blocked = await sensitiveGate(gate.session.user.id);
  if (blocked) return blocked;
  const { id } = await params;
  const item = await load(id);
  if (!item) return err("item not found", 404);
  await db.galleryItem.delete({ where: { id } });
  await deletePhoto(item);
  await audit(gate.session.user.id, "gallery.delete", item);
  return Response.json({ ok: true });
}
