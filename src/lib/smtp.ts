// HatBadal — SMTP sending from Site Settings (TECHNICAL segment:
// smtp_host, smtp_port, smtp_user, smtp_password, smtp_from).
// Server-side only: the password never leaves this module, and raw
// server replies are returned only to the admin test surface.
//
// A small built-in client (node:net / node:tls) instead of a new
// dependency: EHLO, STARTTLS when advertised (implicit TLS on
// port 465), AUTH PLAIN/LOGIN when a user is set, then one
// message. Every failure names the stage that failed so the admin
// diagnostic points at the real problem.

import { connect as netConnect, type Socket } from "node:net";
import { connect as tlsConnect, type TLSSocket } from "node:tls";
import { getSecretSetting, getSetting } from "@/lib/site-settings";

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
  /** Human names of the missing pieces, empty when configured. */
  missing: string[];
}

export async function getSmtpConfig(): Promise<SmtpConfig> {
  const [host, portRaw, user, password, fromRaw] = await Promise.all([
    getSetting<string>("TECHNICAL", "smtp_host", ""),
    getSetting<unknown>("TECHNICAL", "smtp_port", 587),
    getSetting<string>("TECHNICAL", "smtp_user", ""),
    getSecretSetting("TECHNICAL", "smtp_password", ""),
    getSetting<string>("TECHNICAL", "smtp_from", ""),
  ]);
  const port = Number(portRaw);
  const from = (fromRaw || user || "").trim();
  const missing: string[] = [];
  if (!String(host).trim()) missing.push("SMTP host");
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    missing.push("SMTP port (1-65535)");
  if (!from) missing.push("From address (or SMTP user)");
  if (Boolean(String(user).trim()) !== Boolean(password))
    missing.push(
      String(user).trim()
        ? "SMTP password"
        : "SMTP user (password is set without a user)",
    );
  return {
    host: String(host).trim(),
    port: Number.isInteger(port) ? port : 587,
    user: String(user).trim(),
    password,
    from,
    missing,
  };
}

export interface SmtpSendResult {
  ok: boolean;
  /** Stage that finished or failed: connect, greeting, ehlo,
   *  starttls, auth, mail_from, rcpt_to, data, quit. */
  stage: string;
  /** Raw server reply / socket error, admin diagnostics only. */
  detail: string;
}

const TIMEOUT_MS = 15_000;

/** RFC 2047 encoded-word for non-ASCII (Bangla) subjects so mail
 *  clients render them instead of mojibake. */
function encodeSubject(subject: string): string {
  const clean = subject.replace(/[\r\n]+/g, " ").trim();
  if (/^[\x20-\x7e]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

function extractEmail(value: string): string {
  const match = value.match(/<([^<>@\s]+@[^<>@\s]+)>/);
  return (match ? match[1] : value).trim();
}

/** Send one plain-text email. Never throws: failures come back as
 *  { ok: false, stage, detail } with the raw server reply. */
export async function sendSmtpMail(input: {
  to: string;
  subject: string;
  text: string;
  /** Optional HTML part; sent as multipart/alternative with the
   *  plain text as fallback. */
  html?: string;
}): Promise<SmtpSendResult> {
  const cfg = await getSmtpConfig();
  if (cfg.missing.length > 0) {
    return {
      ok: false,
      stage: "config",
      detail: `Missing: ${cfg.missing.join(", ")}`,
    };
  }
  const fromEmail = extractEmail(cfg.from);
  const toEmail = extractEmail(input.to);

  let socket: Socket | TLSSocket | undefined;
  let buffer = "";
  const waiters: {
    resolve: (line: string) => void;
    reject: (e: Error) => void;
  }[] = [];
  const lines: string[] = [];

  const failAll = (e: Error) => {
    while (waiters.length) waiters.shift()?.reject(e);
  };
  const onData = (chunk: Buffer) => {
    buffer += chunk.toString("utf8");
    let idx: number;
    while ((idx = buffer.indexOf("\r\n")) >= 0) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const waiter = waiters.shift();
      if (waiter) waiter.resolve(line);
      else lines.push(line);
    }
  };
  const nextLine = (): Promise<string> =>
    lines.length
      ? Promise.resolve(lines.shift() as string)
      : new Promise((resolve, reject) => waiters.push({ resolve, reject }));

  /** Read a (possibly multi-line) SMTP reply: "250-..." continues,
   *  "250 ..." ends. Returns the code and the full text. */
  const readReply = async (): Promise<{ code: number; text: string }> => {
    const parts: string[] = [];
    for (;;) {
      const line = await nextLine();
      parts.push(line);
      const match = line.match(/^(\d{3})([ -])/);
      if (!match) return { code: 0, text: parts.join("\n") };
      if (match[2] === " ") return { code: Number(match[1]), text: parts.join("\n") };
    }
  };

  const activeSocket = () => socket as Socket | TLSSocket;
  let stage = "connect";
  try {
    socket = await new Promise<Socket | TLSSocket>((resolve, reject) => {
      const onError = (e: Error) => reject(e);
      const sock =
        cfg.port === 465
          ? tlsConnect(
              { host: cfg.host, port: cfg.port, servername: cfg.host },
              () => {
                sock.removeListener("error", onError);
                resolve(sock);
              },
            )
          : netConnect({ host: cfg.host, port: cfg.port }, () => {
              sock.removeListener("error", onError);
              resolve(sock);
            });
      sock.setTimeout(TIMEOUT_MS, () =>
        sock.destroy(new Error(`Timed out after ${TIMEOUT_MS / 1000}s`)),
      );
      sock.once("error", onError);
    });
    activeSocket().on("data", onData);
    activeSocket().on("error", failAll);
    activeSocket().on("close", () => failAll(new Error("Connection closed")));

    const command = async (
      cmd: string,
      expect: number[],
    ): Promise<{ code: number; text: string }> => {
      activeSocket().write(`${cmd}\r\n`);
      const reply = await readReply();
      if (!expect.includes(reply.code)) {
        throw new Error(reply.text || `Unexpected reply ${reply.code}`);
      }
      return reply;
    };

    stage = "greeting";
    const greeting = await readReply();
    if (greeting.code !== 220) throw new Error(greeting.text);

    stage = "ehlo";
    let ehlo = await command("EHLO hatbodol", [250]);
    if (cfg.port !== 465 && /STARTTLS/i.test(ehlo.text)) {
      stage = "starttls";
      await command("STARTTLS", [220]);
      activeSocket().removeAllListeners("data");
      activeSocket().removeAllListeners("error");
      activeSocket().removeAllListeners("close");
      const plain = socket as Socket;
      socket = await new Promise<TLSSocket>((resolve, reject) => {
        const secure = tlsConnect(
          { socket: plain, servername: cfg.host },
          () => resolve(secure),
        );
        secure.setTimeout(TIMEOUT_MS, () =>
          secure.destroy(new Error(`Timed out after ${TIMEOUT_MS / 1000}s`)),
        );
        secure.once("error", reject);
      });
      buffer = "";
      lines.length = 0;
      activeSocket().on("data", onData);
      activeSocket().on("error", failAll);
      activeSocket().on("close", () => failAll(new Error("Connection closed")));
      stage = "ehlo";
      ehlo = await command("EHLO hatbodol", [250]);
    }

    if (cfg.user) {
      stage = "auth";
      if (/AUTH[^\n]*PLAIN/i.test(ehlo.text)) {
        const token = Buffer.from(
          `\0${cfg.user}\0${cfg.password}`,
          "utf8",
        ).toString("base64");
        await command(`AUTH PLAIN ${token}`, [235]);
      } else {
        await command("AUTH LOGIN", [334]);
        await command(
          Buffer.from(cfg.user, "utf8").toString("base64"),
          [334],
        );
        await command(
          Buffer.from(cfg.password, "utf8").toString("base64"),
          [235],
        );
      }
    }

    stage = "mail_from";
    await command(`MAIL FROM:<${fromEmail}>`, [250]);
    stage = "rcpt_to";
    await command(`RCPT TO:<${toEmail}>`, [250, 251]);
    stage = "data";
    await command("DATA", [354]);
    const dotStuff = (value: string) =>
      value
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((line) => (line.startsWith(".") ? `.${line}` : line))
        .join("\r\n");
    let headers: string;
    let body: string;
    if (input.html) {
      const boundary = `hatbadal-${Date.now().toString(36)}`;
      headers = [
        `From: ${cfg.from}`,
        `To: ${toEmail}`,
        `Subject: ${encodeSubject(input.subject)}`,
        `Date: ${new Date().toUTCString()}`,
        "MIME-Version: 1.0",
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        "",
      ].join("\r\n");
      body = [
        `--${boundary}`,
        'Content-Type: text/plain; charset="utf-8"',
        "Content-Transfer-Encoding: 8bit",
        "",
        dotStuff(input.text),
        `--${boundary}`,
        'Content-Type: text/html; charset="utf-8"',
        "Content-Transfer-Encoding: 8bit",
        "",
        dotStuff(input.html),
        `--${boundary}--`,
      ].join("\r\n");
    } else {
      headers = [
        `From: ${cfg.from}`,
        `To: ${toEmail}`,
        `Subject: ${encodeSubject(input.subject)}`,
        `Date: ${new Date().toUTCString()}`,
        "MIME-Version: 1.0",
        'Content-Type: text/plain; charset="utf-8"',
        "Content-Transfer-Encoding: 8bit",
        "",
      ].join("\r\n");
      body = dotStuff(input.text);
    }
    const accepted = await command(`${headers}\r\n${body}\r\n.`, [250]);
    stage = "quit";
    activeSocket().write("QUIT\r\n");
    activeSocket().end();
    return { ok: true, stage: "data", detail: accepted.text };
  } catch (e) {
    try {
      socket?.destroy();
    } catch {
      // already closed
    }
    return {
      ok: false,
      stage,
      detail: e instanceof Error ? e.message : String(e),
    };
  }
}
