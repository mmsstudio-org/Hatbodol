// HatBodol — public module flags.
// GET /api/modules — no auth. The header nav and the ModuleGate
// component read this so a flag change shows everywhere at once.
// Optional ?keys=a,b limits the reply to those keys. Reading the
// request search params keeps the route dynamic (it must never be
// prerendered at build time, or the flags would freeze at build).

import { getModuleFlagsCached } from "@/lib/public-data";

export async function GET(request: Request) {
  const keys = new URL(request.url).searchParams.get("keys");
  const wanted = keys
    ? new Set(keys.split(",").map((k) => k.trim()).filter(Boolean))
    : null;
  const modules = (await getModuleFlagsCached()).filter(
    (m) => !wanted || wanted.has(m.key),
  );
  return Response.json({ modules });
}
