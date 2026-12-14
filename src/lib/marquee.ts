import { getSetting, setSettingValue, toBool } from "@/lib/site-settings";
import { DEFAULT_MARQUEE, marqueeActive, type MarqueeConfig } from "@/lib/marquee-shared";
export async function getMarqueeConfig(): Promise<MarqueeConfig> {
  const [enabled, textBn, textEn, link, speed, startsAt, endsAt] = await Promise.all([
    getSetting<unknown>("BASIC", "marquee_enabled", false),
    getSetting<string>("BASIC", "marquee_text_bn", ""),
    getSetting<string>("BASIC", "marquee_text_en", ""),
    getSetting<string>("BASIC", "marquee_link", ""),
    getSetting<unknown>("BASIC", "marquee_speed_seconds", 30),
    getSetting<string>("BASIC", "marquee_starts_at", ""),
    getSetting<string>("BASIC", "marquee_ends_at", ""),
  ]);
  return { enabled: toBool(enabled), textBn: textBn ?? "", textEn: textEn ?? "",
    link: link ?? "", speedSeconds: Number(speed) || 30,
    startsAt: startsAt ?? "", endsAt: endsAt ?? "" };
}
export async function getPublicMarquee(): Promise<MarqueeConfig | null> {
  const c = await getMarqueeConfig();
  return marqueeActive(c) ? c : null;
}
export async function saveMarqueeConfig(c: MarqueeConfig, userId: string) {
  const entries: [string, unknown][] = [
    ["marquee_enabled", c.enabled], ["marquee_text_bn", c.textBn],
    ["marquee_text_en", c.textEn], ["marquee_link", c.link],
    ["marquee_speed_seconds", c.speedSeconds],
    ["marquee_starts_at", c.startsAt], ["marquee_ends_at", c.endsAt],
  ];
  for (const [k, v] of entries) await setSettingValue("BASIC", k, v, userId);
}
export { DEFAULT_MARQUEE };
