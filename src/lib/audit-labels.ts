// Human-readable audit labels shared by audit log and dashboard.
const LABELS: Record<string, [string, string]> = {
  "tutor.create": ["টিউটর প্রোফাইল তৈরি হয়েছে", "Tutor profile created"],
  "tutor.update": ["টিউটর প্রোফাইল সম্পাদনা হয়েছে", "Tutor profile updated"],
  "tutor.verification_submit": ["টিউটর যাচাইয়ের কাগজ জমা হয়েছে", "Tutor verification document submitted"],
  "tutor.verify_approve": ["টিউটর যাচাই অনুমোদিত হয়েছে", "Tutor verification approved"],
  "tutor.verify_reject": ["টিউটর যাচাই প্রত্যাখ্যান হয়েছে", "Tutor verification rejected"],
  "tutor.suspend": ["টিউটর বন্ধ করা হয়েছে", "Tutor suspended"],
  "tutor.reactivate": ["টিউটর আবার চালু হয়েছে", "Tutor reactivated"],
  "tutor.remove": ["টিউটর প্রোফাইল সরানো হয়েছে", "Tutor profile removed"],
  "tutor.payment": ["টিউটর ফি যাচাই হয়েছে", "Tutor fee verified"],
  "tutor.free_grant": ["টিউটরকে ফ্রি অ্যাক্সেস দেওয়া হয়েছে", "Tutor free access granted"],
  "tutor.contact_request": ["টিউটরের যোগাযোগ চাওয়া হয়েছে", "Tutor contact requested"],
  "tutor.contact_decision": ["যোগাযোগের অনুরোধের সিদ্ধান্ত হয়েছে", "Contact request decided"],
  "tutor.application": ["টিউটর আবেদন করেছেন", "Tutor applied"],
  "tutor.application_decision": ["টিউটর আবেদনের সিদ্ধান্ত হয়েছে", "Tutor application decided"],
  "guardian.create": ["টিউটর চাওয়া পোস্ট হয়েছে", "Tutor-wanted post created"],
  "guardian.update": ["টিউটর চাওয়া পোস্ট বদল হয়েছে", "Tutor-wanted post updated"],
  "area.create": ["এলাকা যোগ করা হয়েছে", "Area created"],
  "area.edit": ["এলাকা সম্পাদনা করা হয়েছে", "Area edited"],
  "area.enable": ["এলাকা চালু করা হয়েছে", "Area enabled"],
  "area.disable": ["এলাকা বন্ধ করা হয়েছে", "Area disabled"],
  "area.delete": ["এলাকা মুছে ফেলা হয়েছে", "Area deleted"],
  "area.delete.denied": ["এলাকা মোছা আটকানো হয়েছে", "Area delete denied"],
  "audit.clean": ["পুরনো অডিট লগ মোছা হয়েছে", "Old audit logs cleaned"],
  "blog.create": ["ব্লগ পোস্ট তৈরি হয়েছে", "Blog post created"],
  "blog.update": ["ব্লগ পোস্ট সম্পাদনা হয়েছে", "Blog post updated"],
  "blog.publish": ["ব্লগ পোস্ট প্রকাশ হয়েছে", "Blog post published"],
  "blog.unpublish": ["ব্লগ পোস্ট অপ্রকাশিত হয়েছে", "Blog post unpublished"],
  "blog.delete": ["ব্লগ পোস্ট মোছা হয়েছে", "Blog post deleted"],
  "gallery.create": ["গ্যালারি আইটেম যোগ হয়েছে", "Gallery item created"],
  "gallery.update": ["গ্যালারি আইটেম সম্পাদনা হয়েছে", "Gallery item updated"],
  "gallery.delete": ["গ্যালারি আইটেম মোছা হয়েছে", "Gallery item deleted"],
  "limit.change": ["সীমা বদলানো হয়েছে", "Limits changed"],
  "listing.approve": ["লিস্টিং অনুমোদিত হয়েছে", "Listing approved"],
  "listing.approve.bulk": ["একাধিক লিস্টিং অনুমোদিত হয়েছে", "Listings approved in bulk"],
  "listing.resubmit": ["লিস্টিং ঠিক করে আবার পাঠানো হয়েছে", "Listing fixed and resubmitted"],
  "listing.reject": ["লিস্টিং প্রত্যাখ্যান হয়েছে", "Listing rejected"],
  "listing.close": ["বিক্রেতা লিস্টিং সরিয়ে ফেলেছেন", "Seller closed the listing"],
  "listing.hide": ["লিস্টিং লুকানো হয়েছে", "Listing hidden"],
  "listing.unhide": ["লিস্টিং আবার দেখানো হয়েছে", "Listing unhidden"],
  "listing.sold_mark": ["বিক্রি সম্পন্ন চিহ্নিত হয়েছে", "Listing marked sold"],
  "listing.sold_revert": ["বিক্রি ফিরিয়ে আবার Active করা হয়েছে", "Sold listing reverted to active"],
  "listing.delete": ["লিস্টিং মোছা হয়েছে", "Listing deleted"],
  "cleanup.run": ["পরিষ্কার কাজ চলেছে", "Cleanup run"],
  "push.broadcast": ["সবাইকে ব্রডকাস্ট পাঠানো হয়েছে", "Broadcast sent to all users"],
  "proposal.decline": ["প্রস্তাব প্রত্যাখ্যান হয়েছে", "Proposal declined"],
  "listing_block.create": ["ক্রেতাকে এই লিস্টিং থেকে ব্লক করা হয়েছে", "Buyer blocked from a listing"],
  "listing_block.remove": ["ক্রেতার ব্লক তুলে নেওয়া হয়েছে", "Buyer unblocked from a listing"],
  "listing.telegram_approve": ["Telegram থেকে লিস্টিং অনুমোদিত", "Listing approved from Telegram"],
  "listing.telegram_decline": ["Telegram থেকে লিস্টিং প্রত্যাখ্যান", "Listing declined from Telegram"],
  "mcp_key.create": ["MCP key তৈরি হয়েছে", "MCP key created"],
  "mcp_key.delete": ["MCP key মোছা হয়েছে", "MCP key deleted"],
  "mcp_key.reveal": ["MCP key দেখা হয়েছে", "MCP key revealed"],
  "mcp_key.rename": ["MCP key-এর নাম বদল হয়েছে", "MCP key renamed"],
  "mcp_key.permissions": ["MCP key-এর অনুমতি বদল হয়েছে", "MCP key permissions changed"],
  "mcp_key.enable": ["MCP key চালু হয়েছে", "MCP key enabled"],
  "mcp_key.disable": ["MCP key বন্ধ হয়েছে", "MCP key disabled"],
  "module.toggle": ["মডিউল চালু/বন্ধ হয়েছে", "Module toggled"],
  "module.areas": ["মডিউলের এলাকা বদলানো হয়েছে", "Module areas changed"],
  "new_book.create": ["নতুন বই যোগ হয়েছে", "New book created"],
  "new_book.update": ["নতুন বই সম্পাদনা হয়েছে", "New book updated"],
  "new_book.delete": ["নতুন বই মোছা হয়েছে", "New book deleted"],
  "profile.display_name": ["প্রদর্শিত নাম বদলানো হয়েছে", "Display name changed"],
  "phone.set": ["ফোন নম্বর সংরক্ষিত হয়েছে", "Phone number saved"],
  "phone.remove": ["ফোন নম্বর সরানো হয়েছে", "Phone number removed"],
  "phone.verify": ["ফোন যাচাই হয়েছে", "Phone verified"],
  "phone.otp_request": ["ফোন OTP পাঠানো হয়েছে", "Phone OTP requested"],
  "phone.otp_verify": ["ফোন OTP যাচাই হয়েছে", "Phone OTP verified"],
  "phone.verification.toggle": ["ফোন যাচাইয়ের নিয়ম বদলেছে", "Phone verification rule changed"],
  "report.resolve": ["রিপোর্ট সমাধান হয়েছে", "Report resolved"],
  "report.phone.unbind": ["রিপোর্ট থেকে ফোন সরানো হয়েছে", "Phone unbound from report"],
  "role.create": ["রোল তৈরি হয়েছে", "Role created"],
  "role.update": ["রোল সম্পাদনা হয়েছে", "Role updated"],
  "role.delete": ["রোল মোছা হয়েছে", "Role deleted"],
  "role.assign": ["রোল দেওয়া হয়েছে", "Role assigned"],
  "role.unassign": ["রোল সরানো হয়েছে", "Role unassigned"],
  "settings.update": ["সাইট সেটিংস বদলানো হয়েছে", "Site settings updated"],
  "settings.asset": ["লোগো/ফেভিকন বদলানো হয়েছে", "Logo/favicon updated"],
  "settings.purge": ["সেটিংস ক্যাশ পরিষ্কার হয়েছে", "Settings cache purged"],
  "settings.storage_providers": ["স্টোরেজ প্রোভাইডার বদলানো হয়েছে", "Storage providers updated"],
  "storage.provider_delete": ["স্টোরেজ প্রোভাইডার ট্র্যাশে গেছে", "Storage provider moved to trash"],
  "storage.provider_restore": ["স্টোরেজ প্রোভাইডার ফিরিয়ে আনা হয়েছে", "Storage provider restored"],
  "storage.provider_purge": ["স্টোরেজ প্রোভাইডার স্থায়ীভাবে মোছা হয়েছে", "Storage provider permanently deleted"],
  "telegram.success": ["Telegram কাজ সফল হয়েছে", "Telegram action succeeded"],
  "telegram.failure": ["Telegram কাজ ব্যর্থ হয়েছে", "Telegram action failed"],
  "user.role.change": ["ব্যবহারকারীর ভূমিকা বদলেছে", "User role changed"],
  "user.suspend": ["ব্যবহারকারী বন্ধ করা হয়েছে", "User suspended"],
  "user.restore": ["ব্যবহারকারী ফিরিয়ে আনা হয়েছে", "User restored"],
  "user.warn": ["ব্যবহারকারীকে সতর্ক করা হয়েছে", "User warned"],
  "user.suspend_note_edit": ["বন্ধের নোট বদলানো হয়েছে", "Suspension note edited"],
  "user.admin_edit": ["অ্যাডমিন প্রোফাইল বদলেছেন", "Admin edited profile"],
};

export function auditActionLabel(action: string, lang: "bn" | "en"): string {
  const known = LABELS[action];
  if (known) return lang === "bn" ? known[0] : known[1];
  return action
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function auditEntityLabel(entityType: string, lang: "bn" | "en"): string {
  const map: Record<string, [string, string]> = {
    AddressNode: ["এলাকা", "Area"],
    AuditLog: ["অডিট লগ", "Audit log"],
    BlogPost: ["ব্লগ পোস্ট", "Blog post"],
    Donation: ["অনুদান", "Donation"],
    GalleryItem: ["গ্যালারি", "Gallery"],
    LimitConfig: ["সীমা", "Limits"],
    Listing: ["লিস্টিং", "Listing"],
    McpApiKey: ["MCP key", "MCP key"],
    ModuleFlag: ["মডিউল", "Module"],
    NewBook: ["নতুন বই", "New book"],
    Report: ["রিপোর্ট", "Report"],
    SiteSetting: ["সাইট সেটিংস", "Site settings"],
    StorageProvider: ["স্টোরেজ", "Storage"],
    Telegram: ["Telegram", "Telegram"],
    User: ["ব্যবহারকারী", "User"],
  };
  const known = map[entityType];
  return known ? (lang === "bn" ? known[0] : known[1]) : entityType;
}

export function auditDetailsSummary(details: unknown): string {
  if (details === null || details === undefined) return "";
  if (typeof details === "string") return details;
  if (typeof details !== "object") return String(details);
  return Object.entries(details as Record<string, unknown>)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => {
      const label = k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
      const value = Array.isArray(v)
        ? v.join(", ")
        : typeof v === "object"
          ? "updated"
          : String(v);
      return `${label}: ${value}`;
    })
    .join(" · ");
}
