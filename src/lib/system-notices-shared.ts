// HatBodol — system notice rules, pure helpers shared by the
// admin panel form, the APIs and the tests. No DB or Firebase
// import here; server work lives in src/lib/system-notices.ts.

export const NOTICE_AUDIENCES = ["ALL", "TUTORS", "SELLERS", "ADMINS"] as const;
export type NoticeAudience = (typeof NOTICE_AUDIENCES)[number];

export const NOTICE_AUDIENCE_LABELS: Record<NoticeAudience, [string, string]> = {
  ALL: ["সব ব্যবহারকারী", "All users"],
  TUTORS: ["টিউটররা", "Tutors"],
  SELLERS: ["বিক্রেতারা", "Sellers"],
  ADMINS: ["অ্যাডমিনরা", "Admins"],
};

export const MAX_NOTICE_TITLE_LENGTH = 100;
export const MAX_NOTICE_BODY_LENGTH = 1000;
export const MAX_NOTICE_LINK_LENGTH = 500;
export const MAX_NOTICE_EXPIRY_DAYS = 365;

export interface NoticeInput {
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  link: string | null;
  audience: NoticeAudience;
  pinned: boolean;
  /** 0 or null means the notice never expires. */
  expiryDays: number | null;
  sendPush: boolean;
}

function text(raw: unknown): string {
  return typeof raw === "string" ? raw.trim() : "";
}

/** Validate a notice publish/edit payload from the admin panel. */
export function validateNotice(
  raw: Record<string, unknown>,
): { value: NoticeInput } | { error: string } {
  const titleBn = text(raw.titleBn);
  const titleEn = text(raw.titleEn);
  const bodyBn = text(raw.bodyBn);
  const bodyEn = text(raw.bodyEn);
  if (!titleBn || !titleEn) {
    return { error: "Title is required in both Bangla and English" };
  }
  if (
    titleBn.length > MAX_NOTICE_TITLE_LENGTH ||
    titleEn.length > MAX_NOTICE_TITLE_LENGTH
  ) {
    return {
      error: `Title is too long (max ${MAX_NOTICE_TITLE_LENGTH} characters)`,
    };
  }
  if (!bodyBn || !bodyEn) {
    return { error: "Message is required in both Bangla and English" };
  }
  if (
    bodyBn.length > MAX_NOTICE_BODY_LENGTH ||
    bodyEn.length > MAX_NOTICE_BODY_LENGTH
  ) {
    return {
      error: `Message is too long (max ${MAX_NOTICE_BODY_LENGTH} characters)`,
    };
  }
  const linkRaw = text(raw.link);
  let link: string | null = null;
  if (linkRaw) {
    if (linkRaw.length > MAX_NOTICE_LINK_LENGTH) {
      return { error: "Link is too long" };
    }
    if (linkRaw.startsWith("/") && !linkRaw.startsWith("//")) {
      link = linkRaw;
    } else {
      try {
        const url = new URL(linkRaw);
        if (url.protocol !== "https:") {
          return { error: "Link must be a site path or an https URL" };
        }
        link = linkRaw;
      } catch {
        return { error: "Link must be a site path or an https URL" };
      }
    }
  }
  const audience = text(raw.audience) as NoticeAudience;
  if (!NOTICE_AUDIENCES.includes(audience)) {
    return { error: "Audience must be ALL, TUTORS, SELLERS or ADMINS" };
  }
  let expiryDays: number | null = null;
  if (raw.expiryDays !== undefined && raw.expiryDays !== null && raw.expiryDays !== "") {
    const n = Number(raw.expiryDays);
    if (!Number.isInteger(n) || n < 0 || n > MAX_NOTICE_EXPIRY_DAYS) {
      return {
        error: `Expiry must be 0 to ${MAX_NOTICE_EXPIRY_DAYS} days (0 = never)`,
      };
    }
    expiryDays = n === 0 ? null : n;
  }
  return {
    value: {
      titleBn,
      titleEn,
      bodyBn,
      bodyEn,
      link,
      audience,
      pinned: raw.pinned === true,
      expiryDays,
      sendPush: raw.sendPush === true,
    },
  };
}

/** Expiry stamp for a publish/edit, from the day count. */
export function noticeExpiresAt(
  expiryDays: number | null,
  now: Date = new Date(),
): Date | null {
  if (!expiryDays) return null;
  return new Date(now.getTime() + expiryDays * 24 * 60 * 60 * 1000);
}

export function noticeIsExpired(
  expiresAt: Date | string | null,
  now: Date = new Date(),
): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt).getTime() <= now.getTime();
}

/** Whole days left before expiry, for the edit form. Null when
 *  the notice never expires, 0 when already expired. */
export function noticeExpiryDaysLeft(
  expiresAt: Date | string | null,
  now: Date = new Date(),
): number | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - now.getTime();
  if (ms <= 0) return 0;
  return Math.ceil(ms / (24 * 60 * 60 * 1000));
}
