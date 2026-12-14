// HatBodol — MCP key permission scopes.
// Each key carries its own scope list, editable anytime by a Super
// Admin; changes take effect on the very next MCP request because
// validation reads the row fresh. Tools a key may not use are not
// registered for that key at all, so they never appear in its tool
// list.
//
// Default policy (13 Dec 2026): read scopes are ON by default for
// every key; serious scopes (write, review, manage, create,
// publish, update, toggle, broadcast, delete) are OFF by default
// and a Super Admin switches them on per key when needed.
//
// How existing keys gain the new read scopes: the read scopes
// added in the 13 Dec 2026 expansion (NEW_READ_SCOPES below) are
// implicit-on. A stored permissions list that says nothing about
// them still gets them, so keys created before the expansion gain
// the new read tools with no admin action, while every new
// serious scope stays off until explicitly stored. The two older
// read scopes (locations.read, blog.read) are NOT implicit: a key
// that had one switched off before keeps it off, and serious
// scopes a key already had stored stay as they were.
//
// Switching a new read scope OFF still works: the admin API stores
// an explicit "off:<scope>" marker in the same String[] column
// (see encodeMcpScopes), and effectiveMcpScopes honours it. The
// admin UI and the audit log always show effective scopes, never
// the markers. No schema change was needed for this.

// [key, group, labelBn, labelEn, descBn, descEn, tools]
const SCOPE_DEFS = [
  ["listings.read", "listings", "বিজ্ঞাপন দেখা", "Listings: read", "সব স্ট্যাটাসের বিজ্ঞাপন তালিকা, বিস্তারিত ও পরিসংখ্যান দেখা", "List listings in every status, full detail and stats", ["listings_list", "listing_get", "listings_stats"]],
  ["listings.review", "listings", "বিজ্ঞাপন অনুমোদন ও প্রত্যাখ্যান", "Listings: review", "রিভিউতে থাকা বিজ্ঞাপন অনুমোদন বা কারণসহ প্রত্যাখ্যান, একসাথে অনেকগুলো অনুমোদন", "Approve or reject listings in review, bulk approve", ["listing_approve", "listing_reject", "listing_bulk_approve"]],
  ["listings.manage", "listings", "বিজ্ঞাপন লুকানো ও ফেরত আনা", "Listings: manage", "বিজ্ঞাপন লুকানো এবং লুকানো বিজ্ঞাপন আবার চালু করা", "Hide a listing and reactivate a hidden listing", ["listing_hide", "listing_reactivate"]],
  ["listings.delete", "listings", "বিজ্ঞাপন মুছে ফেলা", "Listings: delete", "বিজ্ঞাপন ও তার ছবি স্থায়ীভাবে মুছে ফেলা", "Permanently delete a listing and its image files", ["listing_delete"]],
  ["blog.read", "blog", "ব্লগ দেখা", "Blog: read", "ব্লগ পোস্টের তালিকা দেখা", "List blog posts, drafts included", ["blog_post_list"]],
  ["blog.create", "blog", "ব্লগ লেখা", "Blog: create", "নতুন ব্লগ পোস্ট তৈরি (খসড়া)", "Create blog posts as drafts", ["blog_post_create"]],
  ["blog.publish", "blog", "ব্লগ প্রকাশ", "Blog: publish", "ব্লগ পোস্ট প্রকাশ বা খসড়ায় ফেরত নেওয়া", "Publish or unpublish blog posts", ["blog_post_publish"]],
  ["blog.update", "blog", "ব্লগ সম্পাদনা", "Blog: update", "ব্লগ পোস্ট সম্পাদনা এবং খসড়ায় ফেরত নেওয়া", "Edit blog posts and return them to draft", ["blog_post_update"]],
  ["blog.delete", "blog", "ব্লগ মুছে ফেলা", "Blog: delete", "ব্লগ পোস্ট ও তার কভার ছবি মুছে ফেলা", "Delete a blog post and its cover image", ["blog_post_delete"]],
  ["gallery.read", "gallery", "গ্যালারি দেখা", "Gallery: read", "গ্যালারির ছবি ও ভিডিওর তালিকা দেখা", "List gallery photos and videos", ["gallery_list"]],
  ["gallery.write", "gallery", "গ্যালারি যোগ ও বদল", "Gallery: write", "গ্যালারিতে ছবি বা YouTube ভিডিও যোগ, সম্পাদনা, দেখানো বা লুকানো, ক্রম বদল", "Add and edit gallery items, show or hide, reorder", ["gallery_create", "gallery_update"]],
  ["gallery.delete", "gallery", "গ্যালারি মুছে ফেলা", "Gallery: delete", "গ্যালারির আইটেম ও তার ছবি মুছে ফেলা", "Delete a gallery item and its photo", ["gallery_delete"]],
  ["locations.read", "locations", "এলাকা দেখা", "Locations: read", "বিভাগ, জেলা, উপজেলা ও এলাকার তালিকা দেখা", "List divisions, districts, upazilas and areas", ["locations_list"]],
  ["locations.write", "locations", "এলাকা যোগ ও বদল", "Locations: write", "এলাকা তৈরি, নাম বদল, চালু বা বন্ধ করা", "Create, rename, enable or disable locations", ["location_create", "location_update", "location_toggle"]],
  ["locations.delete", "locations", "এলাকা মুছে ফেলা", "Locations: delete", "এলাকা ও তার সব শাখা মুছে ফেলা", "Delete a location and its whole subtree", ["location_delete"]],
  ["users.read", "users", "ব্যবহারকারী দেখা", "Users: read", "ব্যবহারকারীর তালিকা ও বিস্তারিত দেখা (ভূমিকা বদল বা নিষেধ করা যাবে না)", "List and view users (no role change, no ban)", ["users_list", "user_get"]],
  ["reports.read", "reports", "রিপোর্ট দেখা", "Reports: read", "ব্যবহারকারীদের রিপোর্টের তালিকা দেখা", "List user reports", ["reports_list"]],
  ["reports.manage", "reports", "রিপোর্ট নিষ্পত্তি", "Reports: manage", "রিপোর্ট নিষ্পত্তি করা এবং রিপোর্টকারীকে জানানো", "Resolve reports and notify the reporter", ["report_resolve"]],
  ["donations.read", "donations", "অনুদান দেখা", "Donations: read", "অনুদানের তালিকা এবং ৭ ও ৩০ দিনের মোট দেখা (শুধু দেখা)", "List donations with 7 and 30 day totals (read only)", ["donations_list"]],
  ["modules.read", "modules", "মডিউল দেখা", "Modules: read", "মডিউল চালু আছে কি না দেখা", "See which modules are on or off", ["modules_list"]],
  ["modules.manage", "modules", "মডিউল চালু ও বন্ধ", "Modules: manage", "মডিউল চালু বা বন্ধ করা (বই মডিউল বন্ধ করা যাবে না)", "Turn modules on or off (books stays locked on)", ["module_toggle"]],
  ["categories.read", "categories", "ক্যাটাগরি দেখা", "Categories: read", "সব ক্যাটাগরির তালিকা দেখা", "List all categories", ["categories_list"]],
  ["categories.write", "categories", "ক্যাটাগরি যোগ ও বদল", "Categories: write", "ক্যাটাগরি তৈরি, নাম বদল, চালু বা বন্ধ, ক্রম বদল", "Create and edit categories, enable, disable, reorder", ["category_create", "category_update"]],
  ["settings.read", "settings", "সাইট সেটিংস দেখা", "Site settings: read", "শুধু BASIC সেটিংস দেখা, কোনো গোপন তথ্য নয়", "Read BASIC site settings only, never secrets", ["site_settings_get"]],
  ["settings.write", "settings", "সাইট সেটিংস বদল", "Site settings: write", "শুধু BASIC সেটিংস বদলানো, যাচাইসহ", "Update BASIC site settings only, validated", ["site_settings_update"]],
  ["push.broadcast", "push", "সবাইকে পুশ বার্তা", "Push: broadcast", "সব ব্যবহারকারীর ডিভাইসে পুশ নোটিফিকেশন পাঠানো", "Send a push notification to every user device", ["push_broadcast"]],
  ["stats.read", "stats", "ড্যাশবোর্ড পরিসংখ্যান", "Stats: read", "ড্যাশবোর্ডের সংখ্যা ও পরিসংখ্যান দেখা", "Read dashboard numbers and statistics", ["dashboard_stats"]],
  ["audit.read", "audit", "অডিট লগ দেখা", "Audit: read", "অডিট লগের তালিকা দেখা", "List audit log entries", ["audit_log_list"]],
] as const;

export type McpScope = (typeof SCOPE_DEFS)[number][0];

export interface McpScopeInfo {
  key: McpScope;
  group: string;
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
  tools: readonly string[];
}

export const MCP_SCOPES: McpScopeInfo[] = SCOPE_DEFS.map(
  ([key, group, labelBn, labelEn, descBn, descEn, tools]) => ({
    key,
    group,
    labelBn,
    labelEn,
    descBn,
    descEn,
    tools,
  }),
);

export const ALL_MCP_SCOPES: McpScope[] = MCP_SCOPES.map((s) => s.key);

/** Group headings for the admin permission switches, in order. */
export const MCP_SCOPE_GROUPS: {
  key: string;
  labelBn: string;
  labelEn: string;
}[] = [
  { key: "listings", labelBn: "বিজ্ঞাপন", labelEn: "Listings" },
  { key: "blog", labelBn: "ব্লগ", labelEn: "Blog" },
  { key: "gallery", labelBn: "গ্যালারি", labelEn: "Gallery" },
  { key: "locations", labelBn: "এলাকা", labelEn: "Locations" },
  { key: "users", labelBn: "ব্যবহারকারী", labelEn: "Users" },
  { key: "reports", labelBn: "রিপোর্ট", labelEn: "Reports" },
  { key: "donations", labelBn: "অনুদান", labelEn: "Donations" },
  { key: "modules", labelBn: "মডিউল", labelEn: "Modules" },
  { key: "categories", labelBn: "ক্যাটাগরি", labelEn: "Categories" },
  { key: "settings", labelBn: "সাইট সেটিংস", labelEn: "Site settings" },
  { key: "push", labelBn: "পুশ নোটিফিকেশন", labelEn: "Push" },
  { key: "stats", labelBn: "পরিসংখ্যান", labelEn: "Stats" },
  { key: "audit", labelBn: "অডিট লগ", labelEn: "Audit log" },
];

/** Read scopes: ON by default for every key. */
export const READ_MCP_SCOPES: McpScope[] = ALL_MCP_SCOPES.filter((s) =>
  s.endsWith(".read"),
);

/** Read scopes added 13 Dec 2026. Implicit-on for existing keys
 *  unless an explicit "off:" marker is stored. locations.read and
 *  blog.read existed before, so their stored state is respected. */
export const NEW_READ_MCP_SCOPES: McpScope[] = READ_MCP_SCOPES.filter(
  (s) => s !== "locations.read" && s !== "blog.read",
);

/** Starting point for a new key: every read scope ON, every
 *  serious scope OFF until a Super Admin switches it on. */
export const DEFAULT_MCP_SCOPES: McpScope[] = [...READ_MCP_SCOPES];

const SCOPE_SET = new Set<string>(ALL_MCP_SCOPES);
const OFF_PREFIX = "off:";

/** Keep only known scopes, de-duplicated, catalogue order. Input
 *  is an effective scope list (admin UI / API), so "off:" markers
 *  are rejected here; they are storage encoding only. */
export function normalizeMcpScopes(input: unknown): McpScope[] | null {
  if (!Array.isArray(input)) return null;
  const wanted = new Set(
    input.filter((v): v is string => typeof v === "string"),
  );
  if ([...wanted].some((v) => !SCOPE_SET.has(v))) return null;
  return ALL_MCP_SCOPES.filter((s) => wanted.has(s));
}

/** Effective scopes for a stored permissions value: stored scopes
 *  plus the implicit new read scopes, minus any "off:" markers.
 *  Unknown stored values are ignored. */
export function effectiveMcpScopes(stored: unknown): McpScope[] {
  const list = Array.isArray(stored)
    ? stored.filter((v): v is string => typeof v === "string")
    : [];
  const on = new Set<string>(list.filter((v) => SCOPE_SET.has(v)));
  for (const scope of NEW_READ_MCP_SCOPES) {
    if (!list.includes(`${OFF_PREFIX}${scope}`)) on.add(scope);
  }
  return ALL_MCP_SCOPES.filter((s) => on.has(s));
}

/** Storage encoding for an effective scope list: the scopes
 *  themselves, plus an "off:" marker for each new read scope the
 *  admin switched off, so it stays off instead of coming back as
 *  implicit-on. */
export function encodeMcpScopes(effective: McpScope[]): string[] {
  const off = NEW_READ_MCP_SCOPES.filter(
    (s) => !effective.includes(s),
  ).map((s) => `${OFF_PREFIX}${s}`);
  return [...effective, ...off];
}
