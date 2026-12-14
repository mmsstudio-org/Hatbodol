// HatBodol — top marquee notice bar shared shape + validation.
export interface MarqueeConfig {
  enabled: boolean;
  textBn: string;
  textEn: string;
  link: string;
  speedSeconds: number;
  startsAt: string;
  endsAt: string;
}
export const DEFAULT_MARQUEE: MarqueeConfig = {
  enabled: false, textBn: "", textEn: "", link: "",
  speedSeconds: 30, startsAt: "", endsAt: "",
};
export function validateMarquee(body: Record<string, unknown>): { value: MarqueeConfig } | { error: string } {
  const textBn = String(body.textBn ?? "").trim().slice(0, 300);
  const textEn = String(body.textEn ?? "").trim().slice(0, 300);
  const link = String(body.link ?? "").trim();
  if (link && !link.startsWith("/") && !/^https:\/\//i.test(link))
    return { error: "Link must be a site path or https URL" };
  const speed = Number(body.speedSeconds ?? 30);
  if (!Number.isFinite(speed) || speed < 10 || speed > 120)
    return { error: "Speed must be 10 to 120 seconds" };
  const startsAt = String(body.startsAt ?? "");
  const endsAt = String(body.endsAt ?? "");
  for (const v of [startsAt, endsAt])
    if (v && Number.isNaN(Date.parse(v))) return { error: "Invalid date" };
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt))
    return { error: "End must be after start" };
  const enabled = body.enabled === true;
  if (enabled && !textBn && !textEn) return { error: "Text is required when enabled" };
  return { value: { enabled, textBn, textEn, link, speedSeconds: Math.round(speed), startsAt, endsAt } };
}
export function marqueeActive(c: MarqueeConfig, now = Date.now()): boolean {
  if (!c.enabled || (!c.textBn && !c.textEn)) return false;
  if (c.startsAt && Date.parse(c.startsAt) > now) return false;
  if (c.endsAt && Date.parse(c.endsAt) <= now) return false;
  return true;
}
