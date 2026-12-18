// HatBadal — SMTP settings test.
// POST /api/admin/settings/smtp-test { email? } — technical
// permission + 15-minute TOTP window, like a settings save. Sends
// one real test email server-side with the SAVED SMTP settings to
// the admin-entered address (default: the admin's own email).
// Raw server replies are returned only on this admin surface.
// Rate limited per admin (audit rows double as the counter) and
// every attempt is audit-logged without the password or body.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { getSmtpConfig, sendSmtpMail } from "@/lib/smtp";
import { getEmailHourlyCap, getSetting } from "@/lib/site-settings";
import {
  EMAIL_TEMPLATE_SAMPLES,
  renderEmailHtml,
} from "@/lib/email-template";

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const admin = gate.session.user;
  const sensitive = await sensitiveGate(admin.id);
  if (sensitive) return sensitive;

  let body: { email?: unknown; template?: unknown } = {};
  try {
    body = (await request.json()) as { email?: unknown; template?: unknown };
  } catch {
    body = {};
  }
  let email = typeof body.email === "string" ? body.email.trim() : "";
  if (!email) {
    const me = await db.user.findUnique({
      where: { id: admin.id },
      select: { email: true },
    });
    email = me?.email ?? "";
  }
  if (!EMAIL_RE.test(email)) {
    return Response.json(
      {
        error:
          "সঠিক ইমেইল ঠিকানা দিন। / Enter a valid email address.",
      },
      { status: 400 },
    );
  }

  const maxTestsPerHour = await getEmailHourlyCap(
    "email_test_max_per_hour",
    50,
  );
  if (maxTestsPerHour > 0) {
    const since = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await db.auditLog.count({
      where: {
        actorId: admin.id,
        action: "smtp.test",
        createdAt: { gte: since },
      },
    });
    if (recent >= maxTestsPerHour) {
      const bnCap = String(maxTestsPerHour).replace(
        /\d/g,
        (d) => "০১২৩৪৫৬৭৮৯"[+d],
      );
      return Response.json(
        {
          error: `এক ঘণ্টায় সর্বোচ্চ ${bnCap}টি টেস্ট ইমেইল পাঠানো যায়। পরে আবার চেষ্টা করুন। / At most ${maxTestsPerHour} test emails per hour. Please try again later.`,
          code: "rate_limited",
        },
        { status: 429, headers: { "Retry-After": "3600" } },
      );
    }
  }

  const cfg = await getSmtpConfig();
  if (cfg.missing.length > 0) {
    const detail = `Missing: ${cfg.missing.join(", ")}`;
    await db.auditLog.create({
      data: {
        actorId: admin.id,
        action: "smtp.test",
        entityType: "SiteSetting",
        entityId: "smtp",
        details: { to: email, ok: false, stage: "config", detail },
      },
    });
    return Response.json(
      {
        ok: false,
        stage: "config",
        error: `SMTP সেট করা নেই। আগে সেভ করুন: ${cfg.missing.join(", ")}। / SMTP is not configured. Save these first: ${cfg.missing.join(", ")}.`,
        detail,
      },
      { status: 400 },
    );
  }

  const siteTitle = await getSetting<string>(
    "BASIC",
    "site_title_bn",
    "হাতবদল",
  );
  const templateKey =
    typeof body.template === "string" ? body.template : "";
  const sample = EMAIL_TEMPLATE_SAMPLES[templateKey];
  if (sample) {
    const publicUrl = (
      await getSetting<string>("TECHNICAL", "site_public_url", "")
    ).replace(/\/$/, "");
    const origin = /^https:\/\//.test(publicUrl)
      ? publicUrl
      : "https://hatbadal.com";
    const link = `${origin}${sample.path}`;
    const result = await sendSmtpMail({
      to: email,
      subject: `হাতবদল · ${sample.titleBn}`,
      text: [
        sample.titleBn,
        "",
        sample.bodyBn,
        "",
        `হাতবদলে দেখুন: ${link}`,
        "",
        "(এটা অ্যাডমিন টেমপ্লেট টেস্ট ইমেইল।)",
      ].join("\n"),
      html: renderEmailHtml({
        bn: true,
        title: sample.titleBn,
        body: sample.bodyBn,
        link,
        logoUrl: `${origin}/api/brand/logo`,
      }),
    });
    await db.auditLog.create({
      data: {
        actorId: admin.id,
        action: "smtp.test",
        entityType: "SiteSetting",
        entityId: "smtp",
        details: {
          to: email,
          template: templateKey,
          ok: result.ok,
          stage: result.stage,
          detail: result.detail.slice(0, 500),
        },
      },
    });
    if (!result.ok) {
      return Response.json(
        {
          ok: false,
          stage: result.stage,
          error: `টেস্ট ইমেইল পাঠানো যায়নি (${result.stage}): ${result.detail} / Test email could not be sent (${result.stage}): ${result.detail}`,
          detail: result.detail,
        },
        { status: 502 },
      );
    }
    return Response.json({
      ok: true,
      stage: result.stage,
      to: email,
      template: templateKey,
      detail: result.detail,
    });
  }
  const result = await sendSmtpMail({
    to: email,
    subject: `${siteTitle} — SMTP test / টেস্ট ইমেইল`,
    text: [
      `${siteTitle} থেকে টেস্ট ইমেইল পাঠানো হয়েছে। SMTP সেটিংস ঠিকমতো কাজ করছে।`,
      "",
      "This is a test email from HatBadal. The saved SMTP settings work.",
      "",
      `Server: ${cfg.host}:${cfg.port}`,
      `From: ${cfg.from}`,
    ].join("\n"),
  });
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: "smtp.test",
      entityType: "SiteSetting",
      entityId: "smtp",
      details: {
        to: email,
        ok: result.ok,
        stage: result.stage,
        host: cfg.host,
        port: cfg.port,
        detail: result.detail.slice(0, 500),
      },
    },
  });
  if (!result.ok) {
    return Response.json(
      {
        ok: false,
        stage: result.stage,
        error: `টেস্ট ইমেইল পাঠানো যায়নি (${result.stage}): ${result.detail} / Test email could not be sent (${result.stage}): ${result.detail}`,
        detail: result.detail,
      },
      { status: 502 },
    );
  }
  return Response.json({
    ok: true,
    stage: result.stage,
    to: email,
    detail: result.detail,
  });
}
