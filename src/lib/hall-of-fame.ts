// HatBodol — Hall of Fame shared shapes and validation (13 Dec
// 2026). Awards, photos and YouTube videos listed together on the
// home page and /hall-of-fame. Videos are YouTube only; photos go
// through the storage system provider-tracked. Descriptions are
// rich text (Tiptap JSON), Bangla and English, rendered with the
// same BlogContent renderer as blog posts.

import { isValidTiptapDoc, tiptapText } from "@/lib/blog";
import { youtubeVideoId } from "@/lib/media";

export type HallOfFameType = "VIDEO" | "PHOTO";
export type HallOfFameSort = "manual" | "newest" | "oldest";

export interface HallOfFameRow {
  id: string;
  type: HallOfFameType;
  titleBn: string;
  titleEn: string | null;
  descriptionBn: unknown;
  descriptionEn: unknown;
  youtubeUrl: string | null;
  youtubeId: string | null;
  photoUrl: string | null;
  photoStorageKey: string | null;
  photoProviderId: string | null;
  photoSizeBytes: number | null;
  sortOrder: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Public card shape (home section + /hall-of-fame grid). */
export interface HallOfFameCard {
  id: string;
  type: HallOfFameType;
  titleBn: string;
  titleEn: string | null;
  descriptionBn: unknown;
  descriptionEn: unknown;
  youtubeId: string | null;
  photoUrl: string | null;
  createdAt: string;
}

export function toHallOfFameCard(row: HallOfFameRow): HallOfFameCard {
  return {
    id: row.id,
    type: row.type,
    titleBn: row.titleBn,
    titleEn: row.titleEn,
    descriptionBn: row.descriptionBn,
    descriptionEn: row.descriptionEn,
    youtubeId: row.youtubeId,
    photoUrl: row.photoUrl,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Admin shape: everything, including where the photo lives. */
export interface AdminHallOfFameItem extends HallOfFameCard {
  youtubeUrl: string | null;
  photoStorageKey: string | null;
  photoProviderId: string | null;
  photoSizeBytes: number | null;
  sortOrder: number;
  isPublished: boolean;
  updatedAt: string;
}

export function toAdminHallOfFameItem(
  row: HallOfFameRow,
): AdminHallOfFameItem {
  return {
    ...toHallOfFameCard(row),
    youtubeUrl: row.youtubeUrl,
    photoStorageKey: row.photoStorageKey,
    photoProviderId: row.photoProviderId,
    photoSizeBytes: row.photoSizeBytes,
    sortOrder: row.sortOrder,
    isPublished: row.isPublished,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Prisma orderBy for each sort choice. Manual order is the
 *  admin-arranged sortOrder (newest first inside equal orders). */
export function hallOfFameOrderBy(sort: HallOfFameSort) {
  if (sort === "newest") return [{ createdAt: "desc" as const }];
  if (sort === "oldest") return [{ createdAt: "asc" as const }];
  return [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }];
}

export function parseHallOfFameSort(raw: string | null): HallOfFameSort {
  return raw === "newest" || raw === "oldest" ? raw : "manual";
}

export function parseHallOfFameType(
  raw: string | null,
): HallOfFameType | null {
  const v = (raw ?? "").trim().toUpperCase();
  return v === "VIDEO" || v === "PHOTO" ? v : null;
}

const TITLE_MAX = 200;

function str(body: Record<string, unknown>, key: string): string {
  return typeof body[key] === "string" ? body[key].trim() : "";
}

/** A rich-text field: absent/empty becomes null, a present value
 *  must be a valid Tiptap document with some text in it. */
function description(
  body: Record<string, unknown>,
  key: string,
): { value: unknown } | { error: string } {
  const v = body[key];
  if (v === undefined || v === null) return { value: null };
  if (!isValidTiptapDoc(v)) {
    return { error: "Description must be a rich text document" };
  }
  if (!tiptapText(v).trim()) return { value: null };
  return { value: v };
}

export interface HallOfFameInput {
  type: HallOfFameType;
  titleBn: string;
  titleEn: string | null;
  descriptionBn: unknown;
  descriptionEn: unknown;
  youtubeUrl: string | null;
  youtubeId: string | null;
  photoUrl: string | null;
  photoStorageKey: string | null;
  photoProviderId: string | null;
  photoSizeBytes: number | null;
  isPublished: boolean;
}

/** Validate a create/edit body from the admin form (full object).
 *  Videos must be YouTube links; photos must carry an uploaded
 *  photo URL. The other type's fields are always cleared, so
 *  switching type never leaves stale data behind. */
export function parseHallOfFameBody(
  body: Record<string, unknown>,
): { data: HallOfFameInput } | { error: string } {
  const type = parseHallOfFameType(
    typeof body.type === "string" ? body.type : null,
  );
  if (!type) return { error: "Type must be VIDEO or PHOTO" };
  const titleBn = str(body, "titleBn");
  if (!titleBn) return { error: "Title (Bangla) is required" };
  if (titleBn.length > TITLE_MAX) {
    return { error: `Title is too long (max ${TITLE_MAX} characters)` };
  }
  const titleEnRaw = str(body, "titleEn");
  if (titleEnRaw.length > TITLE_MAX) {
    return { error: `Title is too long (max ${TITLE_MAX} characters)` };
  }
  const descBn = description(body, "descriptionBn");
  if ("error" in descBn) return descBn;
  const descEn = description(body, "descriptionEn");
  if ("error" in descEn) return descEn;

  const base: HallOfFameInput = {
    type,
    titleBn,
    titleEn: titleEnRaw || null,
    descriptionBn: descBn.value,
    descriptionEn: descEn.value,
    youtubeUrl: null,
    youtubeId: null,
    photoUrl: null,
    photoStorageKey: null,
    photoProviderId: null,
    photoSizeBytes: null,
    isPublished: body.isPublished !== false,
  };

  if (type === "VIDEO") {
    const youtubeUrl = str(body, "youtubeUrl");
    const youtubeId = youtubeVideoId(youtubeUrl);
    if (!youtubeId) {
      return {
        error:
          "শুধু সঠিক YouTube লিংক দেওয়া যাবে / Only a valid YouTube link is allowed",
      };
    }
    return { data: { ...base, youtubeUrl, youtubeId } };
  }

  const photoUrl = str(body, "photoUrl");
  if (!photoUrl || !/^https?:\/\//.test(photoUrl)) {
    return { error: "Photo is required" };
  }
  return {
    data: {
      ...base,
      photoUrl,
      photoStorageKey: str(body, "photoStorageKey") || null,
      photoProviderId: str(body, "photoProviderId") || null,
      photoSizeBytes:
        typeof body.photoSizeBytes === "number" && body.photoSizeBytes > 0
          ? Math.round(body.photoSizeBytes)
          : null,
    },
  };
}
