// HatBadal — Auth.js v5 (NextAuth), Google only.
// No password, no email magic link, no other provider. Google is the
// only sign-in method, as the user decided.
// Requires: NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
// DATABASE_URL. Host trust (UntrustedHost) is decided in
// src/lib/auth-trust-host.ts: a pinned AUTH_URL/NEXTAUTH_URL, the
// Vercel platform, dev mode, or an explicit AUTH_TRUST_HOST.
// The Prisma Adapter stores users / accounts / sessions
// in the User / Account / Session tables in prisma/schema.prisma.
// The env SUPER_ADMIN_EMAIL account becomes SUPER_ADMIN on
// Google sign-in (see src/lib/super-admin.ts). Every other
// Google login creates a plain USER; nobody else becomes ADMIN
// or SUPER_ADMIN by signing in, roles are granted from the
// Admin Panel / dynamic roles only. There is deliberately no
// first-user promotion: whoever signs in first on a fresh
// install must not gain control.

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import db from "@/lib/db";
import { ensureEnvSuperAdmin } from "@/lib/super-admin";
import { resolveTrustHost } from "@/lib/auth-trust-host";
import {
  effectiveFullName,
  firstTokenOf,
} from "@/lib/display-name";

// Adapter wrapper: on later Google sign-ins Auth.js calls
// updateUser with the fresh Google profile. Once a user has
// edited their display name, that update must not overwrite the
// name or photo they see on the site, so name/image are stripped
// from the update for those users. Everyone else keeps the
// normal Google profile refresh.
const baseAdapter = PrismaAdapter(db);
const adapter = {
  ...baseAdapter,
  async updateUser(user: Parameters<NonNullable<typeof baseAdapter.updateUser>>[0]) {
    const existing = await db.user.findUnique({
      where: { id: user.id },
      select: { displayName: true },
    });
    if ((existing as { displayName: string | null } | null)?.displayName) {
      const { name: _name, image: _image, ...rest } = user;
      void _name;
      void _image;
      return baseAdapter.updateUser!(rest);
    }
    return baseAdapter.updateUser!(user);
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Explicit, safe host trust. Without this, Auth.js inference
  // ignores NEXTAUTH_URL, so a production `npm start` on
  // localhost (or any self-host without AUTH_URL) fails every
  // /api/auth/* request with UntrustedHost. See
  // src/lib/auth-trust-host.ts for the exact rules and why
  // production does not blindly trust the Host header.
  trustHost: resolveTrustHost(process.env),
  adapter,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: { strategy: "database" },
  events: {
    // Env Super Admin: a Google sign-in whose verified email
    // matches SUPER_ADMIN_EMAIL is (kept) SUPER_ADMIN. Runs for
    // brand-new and returning accounts alike, so setting the
    // env value later and signing in again is enough. Everyone
    // else is untouched; existing Super Admins keep their role.
    async signIn({ user, profile }) {
      if (!user.id) return;
      const p = profile as
        | { email?: string; email_verified?: boolean }
        | undefined;
      await ensureEnvSuperAdmin({
        userId: user.id,
        email: p?.email ?? user.email,
        // Google only issues verified emails for its accounts;
        // trust the profile claim when present, and the stored
        // emailVerified stamp for returning users otherwise.
        emailVerified:
          p?.email_verified ??
          Boolean(
            (user as { emailVerified?: Date | null }).emailVerified,
          ),
      });
    },
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        // Role is not part of the default session type; attach it so
        // server components can gate admin / site-settings routes.
        // firstName and phoneVerified feed the header profile menu.
        const u = user as {
          role?: string;
          name?: string | null;
          firstName?: string | null;
          displayName?: string | null;
          phoneVerifiedAt?: Date | null;
        };
        // Edited display name wins in the session too, so the
        // header menu, drawer and support page all show it.
        const effective = effectiveFullName(u);
        if (effective) session.user.name = effective;
        (session.user as { role?: string }).role = u.role;
        (session.user as { firstName?: string | null }).firstName =
          firstTokenOf(effective) ?? u.firstName ?? null;
        (session.user as { phoneVerified?: boolean }).phoneVerified =
          Boolean(u.phoneVerifiedAt);
      }
      return session;
    },
  },
});

/** Current user, or null. Use in server components / route handlers. */
export async function currentUser() {
  const session = await auth();
  return session?.user ?? null;
}

/** Current user's role, or null when signed out. */
export async function currentRole(): Promise<
  "USER" | "ADMIN" | "SUPER_ADMIN" | null
> {
  const session = await auth();
  return ((session?.user as { role?: string } | undefined)?.role as
    | "USER"
    | "ADMIN"
    | "SUPER_ADMIN"
    | undefined) ?? null;
}
