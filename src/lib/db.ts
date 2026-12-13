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
import { CACHE_TAGS } from "@/lib/cache-tags";
import { revalidatePublic } from "@/lib/revalidate-public";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

// Public-cache expiry on mutation (docs/cache.md). One hook here
// covers every write path at once: admin routes, MCP tools, the
// Telegram webhook, cron jobs and cleanup. After a successful
// write to a public model, its cache tags expire immediately, so
// the long cache lifetimes in src/lib/public-data.ts never serve
// stale public data after a known change. Reads never expire
// anything, and a listing view-count bump is not a public change.
const MUTATIONS = new Set([
  "create",
  "createMany",
  "update",
  "updateMany",
  "upsert",
  "delete",
  "deleteMany",
]);

const MODEL_TAGS: Record<string, string[]> = {
  listing: [CACHE_TAGS.listings, CACHE_TAGS.homeData],
  category: [CACHE_TAGS.homeData, CACHE_TAGS.listings],
  moduleFlag: [CACHE_TAGS.homeData, CACHE_TAGS.listings, CACHE_TAGS.newBooks],
  blogPost: [CACHE_TAGS.blog],
  galleryItem: [CACHE_TAGS.gallery, CACHE_TAGS.homeData],
  newBook: [CACHE_TAGS.newBooks, CACHE_TAGS.homeData],
  newBookSection: [CACHE_TAGS.newBooks],
  addressNode: [CACHE_TAGS.homeData, CACHE_TAGS.listings],
  user: [CACHE_TAGS.homeData],
  siteSetting: [CACHE_TAGS.settings, CACHE_TAGS.homeCopy],
};

function expirePublicCache(
  model: string,
  operation: string,
  args: unknown,
): void {
  if (!MUTATIONS.has(operation)) return;
  // User writes are mostly profile edits; only a new or removed
  // user changes the public student count.
  if (model === "user" && operation !== "create" && operation !== "delete") {
    return;
  }
  if (model === "listing" && (operation === "update" || operation === "updateMany")) {
    const data = (args as { data?: Record<string, unknown> } | null)?.data;
    const keys = data ? Object.keys(data) : [];
    if (keys.length > 0 && keys.every((k) => k === "viewCount")) return;
  }
  const tags = MODEL_TAGS[model];
  if (tags) revalidatePublic(...tags);
}

function createClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    const base = new PrismaClient({
      log:
        process.env.NODE_ENV === "development"
          ? ["error", "warn"]
          : ["error"],
    });
    globalForPrisma.prisma = base.$extends({
      query: {
        $allModels: {
          async $allOperations({
            model,
            operation,
            args,
            query,
          }: {
            model: string;
            operation: string;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            args: any;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            query: (args: any) => Promise<any>;
          }) {
            const result = await query(args);
            expirePublicCache(model, operation, args);
            return result;
          },
        },
      },
    }) as unknown as PrismaClient;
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
