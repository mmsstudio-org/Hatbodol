// HatBodol — pooled Prisma client.
// Neon Postgres: DATABASE_URL is the pooled connection. Prisma Client
// keeps one client per serverless invocation via the global cache below,
// so connections are reused instead of opening a new one per request.
// Do NOT create `new PrismaClient()` anywhere else; import `db`.
// `DIRECT_URL` (direct, non-pooled) is only used by Prisma Migrate.
//
// Lazy construction: the client is only created on the first actual
// query, not at import time. That keeps `next build` green before
// `prisma generate` has run (generate runs in postinstall on Vercel
// and on the user's Mac). In this VM the Prisma engine download from
// binaries.prisma.sh is currently blocked, so generate cannot run
// here yet; the first real query will throw a clear error until then.

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function createClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log:
        process.env.NODE_ENV === "development"
          ? ["error", "warn"]
          : ["error"],
    });
  }
  return globalForPrisma.prisma;
}

function getClient(): PrismaClient {
  try {
    return createClient();
  } catch (e) {
    throw new Error(
      "Prisma client is not generated yet. Run `npm run db:generate` " +
        "(it runs automatically in postinstall on Vercel / Mac). " +
        `Original error: ${(e as Error).message}`,
    );
  }
}

// Proxy so importing `db` never constructs the client. Every property
// access (db.user, db.$disconnect, ...) creates it on first use.
export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient() as unknown as Record<string | symbol, unknown>;
    const value = client[prop];
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(client)
      : value;
  },
});

export default db;
