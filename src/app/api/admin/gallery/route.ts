// HatBadal — admin Gallery management.
// GET /api/admin/gallery?page= — every item (visible and
//   hidden) in manual order, paginated. Permission
//   admin.gallery (plain Admin included, dynamic roles can
//   grant it too).
// POST /api/admin/gallery — create; new items go to the end
//   of the manual order.

import { adminSession, pageParams } from "@/lib/admin-guard";
import db from "@/lib/db";
import { markStoredFilesAttached } from "@/lib/storage";
import {
  parseGalleryBody,
  toAdminGalleryItem,
  type GalleryRow,
} from "@/lib/gallery";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.gallery" });
  if (!gate.ok) return gate.response;
  const { page, perPage } = pageParams(request, 10);
  const [items, total] = await Promise.all([
    db.galleryItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.galleryItem.count(),
  ]);
  return Response.json({
    items: (items as GalleryRow[]).map(toAdminGalleryItem),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.gallery" });
  if (!gate.ok) return gate.response;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const parsed = parseGalleryBody(body);
  if ("error" in parsed) return err(parsed.error, 400);

  const last = (await db.galleryItem.findFirst({
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  })) as { sortOrder: number } | null;
  const created = (await db.galleryItem.create({
    data: {
      ...parsed.data,
      descriptionBn: parsed.data.descriptionBn as never,
      descriptionEn: parsed.data.descriptionEn as never,
      sortOrder: (last?.sortOrder ?? -1) + 1,
    },
  })) as GalleryRow;
  // Orphan tracking: the photo (and any inline description
  // images) attach to this gallery item.
  await markStoredFilesAttached({
    keys: [created.photoStorageKey],
    urls: [created.photoUrl],
    content: [created.descriptionBn, created.descriptionEn],
    attachedType: "GalleryItem",
    attachedId: created.id,
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "gallery.create",
      entityType: "GalleryItem",
      entityId: created.id,
      details: { type: created.type, titleBn: created.titleBn },
    },
  });
  return Response.json(
    { ok: true, item: toAdminGalleryItem(created) },
    { status: 201 },
  );
}
