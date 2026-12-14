// HatBodol — Auth.js trustHost decision (UntrustedHost fix).
//
// Auth.js refuses to serve /api/auth/* in production unless the
// request host is trusted: [auth][error] UntrustedHost. Its own
// env inference trusts the host when AUTH_URL, AUTH_TRUST_HOST,
// VERCEL or CF_PAGES is set, or outside production. Two gaps bit
// this project:
//
// 1. NEXTAUTH_URL does not count. next-auth pins the request URL
//    to NEXTAUTH_URL/AUTH_URL when set, but @auth/core only looks
//    at AUTH_URL for trustHost. So `npm run build && npm start`
//    on localhost with only NEXTAUTH_URL=http://localhost:3000
//    (exactly what .env.example said) died with UntrustedHost.
// 2. AUTH_TRUST_HOST is read by truthiness, so the string
//    "false" would still trust every host.
//
// This helper makes the decision explicitly and safely:
//
// - AUTH_TRUST_HOST set: parsed as a real boolean
//   (true/1/yes/on, false/0/no/off). An explicit value always
//   wins, in both directions.
// - AUTH_URL or NEXTAUTH_URL set: the origin is pinned by env
//   (next-auth rewrites the request URL to it), so trusting
//   that pinned host is safe. This is the recommended setup
//   for a custom domain and for local production runs.
// - VERCEL / CF_PAGES: the platform sets the host; Auth.js
//   auto-trusts there and so do we.
// - Not production (next dev): trusted, as Auth.js does.
// - Otherwise (production self-host, no pinned URL, no
//   explicit opt-in): NOT trusted. Blindly trusting the Host
//   header in production lets a spoofed Host poison auth
//   callback URLs, so the operator must either pin
//   AUTH_URL/NEXTAUTH_URL or consciously set
//   AUTH_TRUST_HOST=true behind a proxy that sanitises Host.

export interface TrustHostEnv {
  AUTH_TRUST_HOST?: string;
  AUTH_URL?: string;
  NEXTAUTH_URL?: string;
  VERCEL?: string;
  CF_PAGES?: string;
  NODE_ENV?: string;
}

const TRUE_VALUES = new Set(["true", "1", "yes", "on"]);
const FALSE_VALUES = new Set(["false", "0", "no", "off"]);

export function resolveTrustHost(env: TrustHostEnv): boolean {
  const explicit = env.AUTH_TRUST_HOST?.trim().toLowerCase();
  if (explicit) {
    if (TRUE_VALUES.has(explicit)) return true;
    if (FALSE_VALUES.has(explicit)) return false;
    // Unrecognised value: fall through to the safe inference
    // below instead of trusting on a typo.
  }
  if (env.AUTH_URL?.trim() || env.NEXTAUTH_URL?.trim()) return true;
  if (env.VERCEL || env.CF_PAGES) return true;
  if (env.NODE_ENV !== "production") return true;
  return false;
}
