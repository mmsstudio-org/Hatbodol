// HatBodol — general support requests, stored in the Report table
// with a support_* reason so admins handle them in Reports.
import { after } from "next/server";
import { auth } from "@/auth";
import db from "@/lib/db";
import { guardJsonMutation } from "@/lib/request-guard";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getTelegramConfig, telegramTargetChat } from "@/lib/telegram/config";
import { sendTelegramMessage } from "@/lib/telegram/api";

const TYPES = ["account","listing","tutor","payment","bug","other"] as const;

export async function POST(request: Request) {
  const guard = guardJsonMutation(request);
  if (guard) return guard;
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const limited = await enforceRateLimit({
    bucket: "support_request", request, userId,
    userLimitKey: "rate_limit_report_user_per_hour",
    ipLimitKey: "rate_limit_report_ip_per_hour", failClosed: true,
  });
  if (limited) return limited;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  // Honeypot: real users never fill the hidden field.
  if (typeof body.website === "string" && body.website.trim()) {
    return Response.json({ ok: true });
  }
  // Minimum fill time: instant submits are bots.
  const startedAt = Number(body.startedAt);
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < 3000) {
    return Response.json({ error: "too_fast" }, { status: 400 });
  }
  const type = typeof body.type === "string" ? body.type : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 160) : "";
  const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 20) : "";
  if (!TYPES.includes(type as (typeof TYPES)[number])) {
    return Response.json({ error: "invalid type" }, { status: 400 });
  }
  if (message.length < 10 || message.length > 2000) {
    return Response.json({ error: "message length" }, { status: 400 });
  }
  if (!userId && !email && !phone) {
    return Response.json({ error: "contact required" }, { status: 400 });
  }
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return Response.json({ error: "invalid email" }, { status: 400 });
  }
  const report = await db.report.create({
    data: {
      reporterId: userId, reason: `support_${type}`, details: message,
      contactName: name || null, contactEmail: email || null,
      contactPhone: phone || null,
    },
    select: { id: true },
  });
  after(async () => {
    try {
      const cfg = await getTelegramConfig();
      const chat = telegramTargetChat(cfg);
      if (!chat) return;
      const who = userId ? `User ${session?.user?.email ?? userId}` : `Guest ${name} ${email} ${phone}`;
      await sendTelegramMessage(chat,
        `Support request (${type})\n${who}\n\n${message.slice(0, 1500)}\n\nAdmin: /admin/reports`);
    } catch { /* telegram must never break support */ }
  });
  return Response.json({ ok: true, id: (report as { id: string }).id });
}
