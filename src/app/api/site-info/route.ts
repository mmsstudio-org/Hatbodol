import { connection } from "next/server";
import { getSetting } from "@/lib/site-settings";

export async function GET() {
  await connection();
  const contactEmail = await getSetting<string>("BASIC", "contact_email", "");
  return Response.json({ contactEmail: contactEmail.trim() || null });
}
