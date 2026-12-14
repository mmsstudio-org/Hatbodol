// HatBodol: /security.txt alias.
// The canonical location is /.well-known/security.txt (RFC 9116);
// this root alias serves the same body for scanners that only
// check the root. The Canonical line inside still points at the
// .well-known URL.

import { connection } from "next/server";
import { securityTxtResponse } from "@/lib/seo-server";

export async function GET(request: Request) {
  await connection();
  return securityTxtResponse(request);
}
