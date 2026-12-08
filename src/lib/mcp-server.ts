// HatBodol — MCP server (Model Context Protocol, official SDK).
// Tools start with locations and grow from here: list, create,
// update (rename / toggle), delete. Every mutation is validated by
// the same service the admin REST API uses and written to the audit
// log with the MCP key name as the actor.
// Hierarchy: Division > District > Upazila > Area (manual).
// Post offices are NOT a level.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import db from "@/lib/db";
import {
  createLocation,
  deleteLocation,
  listLocationChildren,
  updateLocation,
  type LocationActor,
} from "@/lib/location-admin";

function text(obj: unknown): { content: { type: "text"; text: string }[] } {
  return { content: [{ type: "text" as const, text: JSON.stringify(obj, null, 2) }] };
}

function err(message: string): { content: { type: "text"; text: string }[]; isError: true } {
  return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true as const };
}

export function createMcpServer(keyName: string): McpServer {
  const actor: LocationActor = { type: "mcp", keyName };
  const server = new McpServer({
    name: "hatbodol",
    version: "0.1.0",
  });

  server.tool(
    "locations_list",
    "List locations. No parentSlug lists the Divisions (A-Z). With parentSlug lists that node's children. includeDisabled also returns disabled nodes; otherwise only effectively enabled ones (a disabled parent hides its children).",
    {
      parentSlug: z.string().optional().describe("Slug of the parent node, e.g. 'mymensingh'. Omit for Divisions."),
      includeDisabled: z.boolean().optional().default(false),
    },
    async ({ parentSlug, includeDisabled }) => {
      try {
        let parentId: string | null = null;
        if (parentSlug) {
          const parent = await db.addressNode.findUnique({
            where: { slug: parentSlug },
            select: { id: true },
          });
          if (!parent) return err(`No location with slug '${parentSlug}'`);
          parentId = (parent as { id: string }).id;
        }
        const rows = await listLocationChildren(parentId, includeDisabled);
        return text({
          count: rows.length,
          locations: rows.map((r) => ({
            id: r.id,
            slug: r.slug,
            nameBn: r.nameBn,
            nameEn: r.nameEn,
            level: r.level,
            isEnabled: r.isEnabled,
            effectivelyEnabled: r.effectivelyEnabled,
            childrenCount: r.childrenCount,
            descendantsCount: r.descendantsCount,
          })),
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : "List failed");
      }
    },
  );

  server.tool(
    "location_create",
    "Create a location. Give the parent by slug (omit parentSlug for a top-level Division). The level is the direct child of the parent (Division > District > Upazila > Area). After Upazila comes Area, created manually — post offices are not a level. slug is auto-made from nameEn when omitted.",
    {
      parentSlug: z.string().optional().describe("Slug of the parent, e.g. 'mymensingh_sadar'. Omit for a Division."),
      level: z.string().optional().describe("DIVISION, DISTRICT, UPAZILA or AREA. Defaults to the parent's child level."),
      nameBn: z.string().describe("Name in Bangla, e.g. 'কাচিঝুলি'"),
      nameEn: z.string().describe("Name in English, e.g. 'Kachijhuli'"),
      slug: z.string().optional().describe("URL slug. Auto-made from nameEn when omitted."),
    },
    async ({ parentSlug, level, nameBn, nameEn, slug }) => {
      try {
        let parentId: string | null = null;
        if (parentSlug) {
          const parent = await db.addressNode.findUnique({
            where: { slug: parentSlug },
            select: { id: true },
          });
          if (!parent) return err(`No location with slug '${parentSlug}'`);
          parentId = (parent as { id: string }).id;
        }
        const created = await createLocation(
          { parentId, level, nameBn, nameEn, slug },
          actor,
        );
        return text({ ok: true, ...created });
      } catch (e) {
        return err(e instanceof Error ? e.message : "Create failed");
      }
    },
  );

  server.tool(
    "location_update",
    "Rename a location and/or toggle it on or off, by slug. Toggling a parent OFF hides it and all its descendants everywhere (public pickers, onboarding, post flow) until it is on again. Returns how many descendants the change affects.",
    {
      slug: z.string().describe("Slug of the location to change"),
      nameBn: z.string().optional().describe("New Bangla name"),
      nameEn: z.string().optional().describe("New English name"),
      isEnabled: z.boolean().optional().describe("true to enable, false to disable"),
    },
    async ({ slug, nameBn, nameEn, isEnabled }) => {
      try {
        const node = await db.addressNode.findUnique({
          where: { slug },
          select: { id: true, nameBn: true, nameEn: true },
        });
        if (!node) return err(`No location with slug '${slug}'`);
        const updated = await updateLocation(
          (node as { id: string }).id,
          { nameBn, nameEn, isEnabled },
          actor,
        );
        return text({
          ok: true,
          slug,
          nameBn: (node as { nameBn: string }).nameBn,
          nameEn: (node as { nameEn: string }).nameEn,
          ...updated,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : "Update failed");
      }
    },
  );

  server.tool(
    "location_toggle",
    "Enable or disable a location by slug. Same as location_update with only isEnabled, kept as its own tool so clients can say 'turn off Dhaka division' in one call. Turning a parent OFF hides its whole subtree everywhere.",
    {
      slug: z.string().describe("Slug of the location, e.g. 'dhaka'"),
      isEnabled: z.boolean().describe("true to enable, false to disable"),
    },
    async ({ slug, isEnabled }) => {
      try {
        const node = await db.addressNode.findUnique({
          where: { slug },
          select: { id: true },
        });
        if (!node) return err(`No location with slug '${slug}'`);
        const updated = await updateLocation(
          (node as { id: string }).id,
          { isEnabled },
          actor,
        );
        return text({ ok: true, slug, ...updated });
      } catch (e) {
        return err(e instanceof Error ? e.message : "Toggle failed");
      }
    },
  );

  server.tool(
    "location_delete",
    "Delete a location by slug. Refuses when it has children (the error reports how many) unless force is true, which deletes the whole subtree. Use force carefully: a Division deletes its districts, upazilas and areas.",
    {
      slug: z.string().describe("Slug of the location to delete"),
      force: z.boolean().optional().default(false).describe("true to also delete all children"),
    },
    async ({ slug, force }) => {
      try {
        const node = await db.addressNode.findUnique({
          where: { slug },
          select: { id: true },
        });
        if (!node) return err(`No location with slug '${slug}'`);
        const result = await deleteLocation((node as { id: string }).id, force, actor);
        return text({ ok: true, slug, ...result });
      } catch (e) {
        if (e instanceof Error && e.message === "Has children") {
          const count = (e as Error & { childrenCount?: number }).childrenCount ?? 0;
          return err(
            `Refused: '${slug}' has ${count} child locations. Delete them first, or call again with force=true to delete the whole subtree.`,
          );
        }
        return err(e instanceof Error ? e.message : "Delete failed");
      }
    },
  );

  return server;
}
