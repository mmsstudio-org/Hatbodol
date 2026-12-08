// HatBodol — Auth.js v5 (NextAuth), Google only.
// No password, no email magic link, no other provider. Google is the
// only sign-in method, as the user decided.
// Requires: NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
// DATABASE_URL. The Prisma Adapter stores users / accounts / sessions
// in the User / Account / Session tables in prisma/schema.prisma.
// First created user becomes SUPER_ADMIN automatically (user rule,
// 9 Dec 2026). Every later Google login creates a USER. Nobody else
// becomes ADMIN or SUPER_ADMIN by signing in; roles are granted
// from the Admin Panel / dynamic roles only.

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import db from "@/lib/db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: { strategy: "database" },
  events: {
    // First user in the database becomes Super Admin. The adapter
    // creates the user first, then this runs; if the count is 1,
    // there was no one before them.
    async createUser({ user }) {
      const count = await db.user.count();
      if (count === 1) {
        await db.user.update({
          where: { id: user.id },
          data: { role: "SUPER_ADMIN" },
        });
      }
    },
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        // Role is not part of the default session type; attach it so
        // server components can gate admin / site-settings routes.
        // firstName and verificationLevel feed the header profile menu.
        const u = user as {
          role?: string;
          firstName?: string | null;
          verificationLevel?: string;
        };
        (session.user as { role?: string }).role = u.role;
        (session.user as { firstName?: string | null }).firstName =
          u.firstName ?? null;
        (session.user as { verificationLevel?: string }).verificationLevel =
          u.verificationLevel ?? "L0";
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
