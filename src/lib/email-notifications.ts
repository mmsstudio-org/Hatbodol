// HatBadal — email notifications for key events, sent through
// the admin SMTP settings. Gated three ways: the admin toggle
// (email_notifications_enabled, default OFF), a complete SMTP
// config, and the user's own opt-out (User.notifyEmail, default
// on). Failures are logged (stage only, no address) and never
// break the action that triggered the notification. The email
// carries only the notification title/body already shown in-app
// plus a site link: no phone numbers or private contact details.

import db from "@/lib/db";
import { getSetting, toBool } from "@/lib/site-settings";
import { getSmtpConfig, sendSmtpMail } from "@/lib/smtp";

/** Notification types that also go out by email. */
export const EMAIL_NOTIFICATION_TYPES = new Set([
  "NEW_PROPOSAL",
  "ACCEPTED",
  "TUTOR_CONTACT_REQUEST",
  "TUTOR_APPLICATION",
  "TUTOR_MATCH",
  "LISTING_APPROVED",
  "LISTING_REJECTED",
]);

// Sensible rate cap: at most 20 notification emails per user per
// hour per server process, so a burst of matches cannot flood an
// inbox or burn SMTP quota. In-app and push are unaffected.
const MAX_PER_HOUR = 20;
const sentAt = new Map<string, number[]>();

function withinRateCap(userId: string, now: number): boolean {
  const recent = (sentAt.get(userId) ?? []).filter(
    (t) => now - t < 3_600_000,
  );
  if (recent.length >= MAX_PER_HOUR) {
    sentAt.set(userId, recent);
    return false;
  }
  recent.push(now);
  sentAt.set(userId, recent);
  return true;
}

export async function maybeSendEmailNotification(input: {
  userId: string;
  type: string;
  titleBn: string;
  titleEn: string;
  bodyBn?: string | null;
  bodyEn?: string | null;
  url: string;
}): Promise<void> {
  try {
    if (!EMAIL_NOTIFICATION_TYPES.has(input.type)) return;
    const enabled = toBool(
      await getSetting<unknown>(
        "TECHNICAL",
        "email_notifications_enabled",
        false,
      ),
    );
    if (!enabled) return;
    const smtp = await getSmtpConfig();
    if (smtp.missing.length > 0) return;
    const user = (await db.user.findUnique({
      where: { id: input.userId },
      select: { email: true, lang: true, notifyEmail: true },
    })) as {
      email: string | null;
      lang: string;
      notifyEmail: boolean;
    } | null;
    if (!user?.email || !user.notifyEmail) return;
    if (!withinRateCap(input.userId, Date.now())) return;

    const bn = user.lang !== "en";
    const title = bn ? input.titleBn : input.titleEn;
    const body = (bn ? input.bodyBn : input.bodyEn) ?? "";
    const link = /^https:\/\//.test(input.url)
      ? input.url
      : `${(process.env.NEXTAUTH_URL ?? "").replace(/\/$/, "")}${input.url}`;
    const text = [
      title,
      ...(body ? ["", body] : []),
      "",
      bn ? `হাতবদলে দেখুন: ${link}` : `View on HatBadal: ${link}`,
      "",
      bn
        ? "এই ইমেইল বন্ধ করতে প্রোফাইলের নোটিফিকেশন পছন্দ থেকে ইমেইল নোটিফিকেশন বন্ধ করুন।"
        : "To stop these emails, turn off email notifications in your profile notification preferences.",
    ].join("\n");
    const result = await sendSmtpMail({
      to: user.email,
      subject: `হাতবদল · ${title}`,
      text,
    });
    if (!result.ok) {
      console.error(
        `[email-notification] type=${input.type} stage=${result.stage} failed`,
      );
    }
  } catch (e) {
    console.error(
      `[email-notification] type=${input.type} error=${e instanceof Error ? e.message : "unknown"}`,
    );
  }
}
