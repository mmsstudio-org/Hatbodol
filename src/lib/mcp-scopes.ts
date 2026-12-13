// HatBodol — MCP key permission scopes.
// Each key carries its own scope list, editable anytime by a Super
// Admin; changes take effect on the very next MCP request because
// validation reads the row fresh. Tools a key may not use are not
// registered for that key at all, so they never appear in its tool
// list. Add a scope here when a new tool group arrives; existing
// keys simply do not have it until an admin switches it on.

export const MCP_SCOPES = [
  {
    key: "locations.read",
    labelBn: "এলাকা দেখা",
    labelEn: "Locations: read",
    descBn: "বিভাগ, জেলা, উপজেলা ও এলাকার তালিকা দেখা",
    descEn: "List divisions, districts, upazilas and areas",
    tools: ["locations_list"],
  },
  {
    key: "locations.write",
    labelBn: "এলাকা যোগ ও বদল",
    labelEn: "Locations: write",
    descBn: "এলাকা তৈরি, নাম বদল, চালু বা বন্ধ করা",
    descEn: "Create, rename, enable or disable locations",
    tools: ["location_create", "location_update", "location_toggle"],
  },
  {
    key: "locations.delete",
    labelBn: "এলাকা মুছে ফেলা",
    labelEn: "Locations: delete",
    descBn: "এলাকা ও তার সব শাখা মুছে ফেলা",
    descEn: "Delete a location and its whole subtree",
    tools: ["location_delete"],
  },
  {
    key: "blog.read",
    labelBn: "ব্লগ দেখা",
    labelEn: "Blog: read",
    descBn: "ব্লগ পোস্টের তালিকা দেখা",
    descEn: "List blog posts, drafts included",
    tools: ["blog_post_list"],
  },
  {
    key: "blog.create",
    labelBn: "ব্লগ লেখা",
    labelEn: "Blog: create",
    descBn: "নতুন ব্লগ পোস্ট তৈরি (খসড়া)",
    descEn: "Create blog posts as drafts",
    tools: ["blog_post_create"],
  },
  {
    key: "blog.publish",
    labelBn: "ব্লগ প্রকাশ",
    labelEn: "Blog: publish",
    descBn: "ব্লগ পোস্ট প্রকাশ বা খসড়ায় ফেরত নেওয়া",
    descEn: "Publish or unpublish blog posts",
    tools: ["blog_post_publish"],
  },
] as const;

export type McpScope = (typeof MCP_SCOPES)[number]["key"];

export const ALL_MCP_SCOPES: McpScope[] = MCP_SCOPES.map((s) => s.key);

/** Sensible starting point for a new key: everything except the
 *  destructive locations.delete, which an admin can switch on. */
export const DEFAULT_MCP_SCOPES: McpScope[] = ALL_MCP_SCOPES.filter(
  (s) => s !== "locations.delete",
);

const SCOPE_SET = new Set<string>(ALL_MCP_SCOPES);

/** Keep only known scopes, de-duplicated, catalogue order. */
export function normalizeMcpScopes(input: unknown): McpScope[] | null {
  if (!Array.isArray(input)) return null;
  const wanted = new Set(
    input.filter((v): v is string => typeof v === "string"),
  );
  if ([...wanted].some((v) => !SCOPE_SET.has(v))) return null;
  return ALL_MCP_SCOPES.filter((s) => wanted.has(s));
}
