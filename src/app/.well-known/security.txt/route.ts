// HatBadal: /.well-known/security.txt (RFC 9116).
// How to report a security problem. The body is built in
// src/lib/seo-server.ts and shared with the /security.txt alias.

import { connection } from "next/server";
import { securityTxtResponse } from "@/lib/seo-server";

export async function GET(request: Request) {
  await connection();
  return securityTxtResponse(request);
}
