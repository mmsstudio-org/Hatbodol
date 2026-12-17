// HatBadal — Telegram messages for the tutor module.
// New tutor verification + guardian review + tutor reports go to
// the admin chat with Accept/Deny/View buttons where feasible.
// Reuses the telegram lib patterns: silent no-op when the bot is
// not configured, localhost View buttons omitted by the sender
// retry logic in telegram/api.

import db from "@/lib/db";
import { effectiveDisplayName } from "@/lib/display-name";
import {
  getSiteUrl,
  getTelegramConfig,
  isPublicHttpsUrl,
  sendTelegramMessageDetailed,
  telegramTargetChat,
} from "@/lib/telegram";
import { tutorClassLabel, tutorSubjectLabel } from "@/lib/tutors-shared";

type AdminButton = { text: string; callback_data?: string; url?: string };

async function sendAdmin(
  text: string,
  buttons: AdminButton[][],
): Promise<void> {
  try {
    const cfg = await getTelegramConfig();
    const chat = telegramTargetChat(cfg);
    if (!cfg.token || !chat) return;
    const first = await sendTelegramMessageDetailed(chat, text, {
      inline_keyboard: buttons,
    });
    if (first.ok) return;
    // Telegram rejects URL buttons it cannot open (localhost or
    // plain http bases). Retry once without the URL buttons so
    // the message and its Accept/Deny buttons still arrive.
    const withoutUrl = buttons
      .map((row) => row.filter((button) => !button.url))
      .filter((row) => row.length > 0);
    const hadUrl = withoutUrl.flat().length !== buttons.flat().length;
    if (!hadUrl) return;
    await sendTelegramMessageDetailed(chat, text, {
      inline_keyboard: withoutUrl,
    });
  } catch {
    // Telegram never breaks the user flow.
  }
}

/** Direct portal button using the existing public URL logic
 *  (site_public_url, then site_url, then NEXTAUTH_URL). A
 *  localhost base is attempted as-is; sendAdmin retries without
 *  the button when Telegram rejects it, and the message text
 *  says a public URL is needed in that case. */
async function viewButton(path: string, label = "View") {
  const site = await getSiteUrl().catch(() => "");
  if (!site) return null;
  return {
    button: { text: label, url: `${site.replace(/\/$/, "")}${path}` },
    isPublic: isPublicHttpsUrl(site),
  };
}

export async function notifyTutorPendingTelegram(
  profileId: string,
): Promise<void> {
  const row = await db.tutorProfile.findUnique({
    where: { id: profileId },
    include: {
      user: {
        select: {
          firstName: true,
          displayName: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  });
  if (!row) return;
  const t = row as unknown as {
    id: string;
    subjects: string[];
    classes: string[];
    university: string | null;
    department: string | null;
    experienceYears: number;
    salaryMin: number;
    salaryMax: number;
    note: string;
    user: {
      firstName: string | null;
      displayName: string | null;
      name: string | null;
      email: string | null;
      phone: string | null;
    };
  };
  const name = effectiveDisplayName(t.user) || "Tutor";
  const lines = [
    "New tutor verification pending",
    `Name: ${name}`,
    t.user.email ? `Email: ${t.user.email}` : "",
    t.user.phone ? `Phone: ${t.user.phone}` : "",
    `Subjects: ${t.subjects.map((s) => tutorSubjectLabel(s, "en")).join(", ")}`,
    `Classes: ${t.classes.map((c) => tutorClassLabel(c, "en")).join(", ")}`,
    t.university ? `University: ${t.university}${t.department ? `, ${t.department}` : ""}` : "",
    `Experience: ${t.experienceYears} year(s)`,
    t.salaryMax > t.salaryMin ? `Expected salary: ${t.salaryMin}-${t.salaryMax} BDT` : t.salaryMax > 0 ? `Expected salary: ${t.salaryMax} BDT` : t.salaryMin > 0 ? `Expected salary: ${t.salaryMin} BDT` : "",
    t.note ? `Note: ${t.note}` : "",
    "Open Admin > Tutors > Pending verification to view the document before deciding.",
  ].filter(Boolean);
  const view = await viewButton(
    "/admin/tutors?tab=pending",
    "Open pending verification",
  );
  if (view && !view.isPublic)
    lines.push(
      "Note: the site URL is not public HTTPS, so the portal button may not open from Telegram. Set site_public_url in Site Settings.",
    );
  await sendAdmin(lines.join("\n"), [
    [
      { text: "Accept", callback_data: `tutor_approve:${t.id}` },
      { text: "Deny", callback_data: `tutor_deny:${t.id}` },
    ],
    ...(view ? [[view.button]] : []),
  ]);
}

export async function notifyGuardianReviewTelegram(
  requestId: string,
): Promise<void> {
  const row = await db.guardianRequest.findUnique({
    where: { id: requestId },
    include: {
      guardian: {
        select: { firstName: true, displayName: true, name: true, phone: true },
      },
      area: { select: { nameEn: true, nameBn: true } },
    },
  });
  if (!row) return;
  const g = row as unknown as {
    id: string;
    classLevel: string;
    subjects: string[];
    online: boolean;
    salaryMin: number;
    salaryMax: number;
    daysPerWeek: number;
    note: string;
    guardian: {
      firstName: string | null;
      displayName: string | null;
      name: string | null;
      phone: string | null;
    };
    area: { nameEn: string; nameBn: string } | null;
  };
  const lines = [
    "New tutor-wanted post pending review",
    `Guardian: ${effectiveDisplayName(g.guardian) || "Guardian"}`,
    g.guardian.phone ? `Phone: ${g.guardian.phone}` : "",
    `Class: ${tutorClassLabel(g.classLevel, "en")}`,
    `Subjects: ${g.subjects.map((s) => tutorSubjectLabel(s, "en")).join(", ")}`,
    g.online ? "Mode: Online" : g.area ? `Area: ${g.area.nameEn}` : "",
    g.salaryMax > g.salaryMin ? `Salary: ${g.salaryMin}-${g.salaryMax} BDT` : g.salaryMax > 0 ? `Salary: ${g.salaryMax} BDT` : g.salaryMin > 0 ? `Salary: ${g.salaryMin} BDT` : "",
    `Days per week: ${g.daysPerWeek}`,
    g.note ? `Note: ${g.note}` : "",
  ].filter(Boolean);
  const view = await viewButton("/admin/tutors?tab=guardian", "View in Admin");
  await sendAdmin(lines.join("\n"), [
    [
      { text: "Accept", callback_data: `guardian_approve:${g.id}` },
      { text: "Deny", callback_data: `guardian_deny:${g.id}` },
    ],
    ...(view ? [[view.button]] : []),
  ]);
}

export async function notifyTutorReportTelegram(
  reportId: string,
): Promise<void> {
  const row = await db.report.findUnique({
    where: { id: reportId },
    include: {
      reporter: {
        select: { firstName: true, displayName: true, name: true },
      },
      tutorProfile: {
        include: {
          user: { select: { firstName: true, displayName: true, name: true } },
        },
      },
    },
  });
  if (!row) return;
  const r = row as unknown as {
    id: string;
    reason: string;
    details: string | null;
    tutorProfileId: string | null;
    reporter: { firstName: string | null; displayName: string | null; name: string | null };
    tutorProfile: {
      user: { firstName: string | null; displayName: string | null; name: string | null };
    } | null;
  };
  const lines = [
    "Tutor report",
    `Tutor: ${effectiveDisplayName(r.tutorProfile?.user ?? {}) || "Tutor"}`,
    `Reporter: ${effectiveDisplayName(r.reporter) || "User"}`,
    `Reason: ${r.reason}`,
    r.details ? `Details: ${r.details.slice(0, 500)}` : "",
  ].filter(Boolean);
  const view = r.tutorProfileId
    ? await viewButton(`/tutors/${r.tutorProfileId}`, "View Tutor")
    : null;
  const admin = await viewButton("/admin/tutors?tab=reports", "View in Admin");
  const urlButtons = [view?.button, admin?.button].filter(
    Boolean,
  ) as { text: string; url: string }[];
  await sendAdmin(lines.join("\n"), [
    ...(r.tutorProfileId
      ? [[{ text: "Suspend Tutor", callback_data: `tutor_suspend:${r.tutorProfileId}` }]]
      : []),
    ...(urlButtons.length > 0 ? [urlButtons] : []),
  ]);
}
