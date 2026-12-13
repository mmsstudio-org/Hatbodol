import { connection } from "next/server";
import { getSetting, toBool } from "@/lib/site-settings";

export async function GET() {
  await connection();
  const [contactEmail, analyticsEnabled, performanceEnabled] =
    await Promise.all([
      getSetting<string>("BASIC", "contact_email", ""),
      getSetting<unknown>("TECHNICAL", "analytics_enabled", true),
      getSetting<unknown>("TECHNICAL", "performance_enabled", true),
    ]);
  return Response.json({
    contactEmail: contactEmail.trim() || null,
    analyticsEnabled: toBool(analyticsEnabled),
    performanceEnabled: toBool(performanceEnabled),
  });
}
