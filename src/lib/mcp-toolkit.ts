// HatBadal — shared helpers for MCP tool groups.
// Tool groups live in src/lib/mcp-tools-*.ts and register through
// the gated tool function from src/lib/mcp-server.ts, so a tool
// outside a key's scopes is never registered for that key.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import db from "@/lib/db";
import type { McpScope } from "@/lib/mcp-scopes";

export type GatedTool = (scope: McpScope) => McpServer["tool"];

export interface McpCtx {
  keyName: string;
  can: (scope: McpScope) => boolean;
}

export function text(obj: unknown): {
  content: { type: "text"; text: string }[];
} {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(obj, null, 2) }],
  };
}

export function err(message: string): {
  content: { type: "text"; text: string }[];
  isError: true;
} {
  return {
    content: [{ type: "text" as const, text: `Error: ${message}` }],
    isError: true as const,
  };
}

/** Pagination arguments shared by every list tool. */
export const pageArgs = {
  page: z.number().int().min(1).optional().default(1),
  perPage: z.number().int().min(1).max(100).optional().default(20),
};

/** Paginated list envelope: items plus page, perPage, total. */
export function paged<T>(
  items: T[],
  total: number,
  page: number,
  perPage: number,
) {
  return {
    items,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export function iso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : value;
}

/** Every MCP mutation is audit-logged with the key name as actor. */
export async function auditMcp(
  keyName: string,
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, unknown> = {},
): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: null,
      action,
      entityType,
      entityId,
      details: { mcpKey: keyName, ...details },
    },
  });
}

/** Run a tool body, turning thrown errors into MCP tool errors. */
export async function runTool(
  fn: () => Promise<{ content: { type: "text"; text: string }[] }>,
): Promise<
  | { content: { type: "text"; text: string }[] }
  | { content: { type: "text"; text: string }[]; isError: true }
> {
  try {
    return await fn();
  } catch (e) {
    return err(e instanceof Error ? e.message : "Tool failed");
  }
}
