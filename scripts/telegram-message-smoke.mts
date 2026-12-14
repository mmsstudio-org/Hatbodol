// HatBodol — Telegram message builder smoke test.
// Mock data only; this never calls Telegram or the database.
// Run: npx tsx scripts/telegram-message-smoke.mts

import {
  buildTelegramChannelKeyboard,
  buildTelegramChannelMessage,
  buildTelegramDecisionMessage,
  buildTelegramReviewKeyboard,
  buildTelegramReviewMessage,
  formatTelegramArea,
  type TelegramListingDetails,
} from "@/lib/telegram";

let checks = 0;
function expect(actual: unknown, expected: unknown, label: string) {
  checks += 1;
  if (actual !== expected) {
    throw new Error(
      `${label}: expected ${String(expected)}, got ${String(actual)}`,
    );
  }
}
function expectIncludes(actual: string, expected: string, label: string) {
  checks += 1;
  if (!actual.includes(expected)) {
    throw new Error(`${label}: missing ${expected}\n${actual}`);
  }
}
function expectExcludes(actual: string, expected: string, label: string) {
  checks += 1;
  if (actual.includes(expected)) {
    throw new Error(`${label}: unexpectedly includes ${expected}\n${actual}`);
  }
}

const details: TelegramListingDetails = {
  id: "listing-1",
  status: "REVIEW",
  sellerId: "seller-1",
  title: "HSC পদার্থবিজ্ঞান ১ম পত্র",
  price: 350,
  originalPrice: 850,
  description: "ভালো অবস্থায় আছে। ".repeat(120),
  module: "BOOKS",
  categoryBn: "এইচএসসি",
  categoryEn: "HSC",
  condition: "GOOD",
  areaChain: [
    { level: "AREA", nameBn: "কাচিঝুলি", nameEn: "Kachijhuli" },
    {
      level: "UPAZILA",
      nameBn: "ময়মনসিংহ সদর",
      nameEn: "Mymensingh Sadar",
    },
    { level: "DISTRICT", nameBn: "ময়মনসিংহ", nameEn: "Mymensingh" },
    { level: "DIVISION", nameBn: "ময়মনসিংহ", nameEn: "Mymensingh" },
  ],
  sellerName: "রাফি",
  createdAt: new Date("2026-12-13T08:39:00.000Z"),
  photoCount: 3,
  coverUrl: "https://example.com/cover.webp",
  youtubeVideoId: "abc123XYZ09",
};

expect(
  formatTelegramArea(details.areaChain),
  "কাচিঝুলি (Kachijhuli), ময়মনসিংহ সদর (Mymensingh Sadar), ময়মনসিংহ (Mymensingh), ময়মনসিংহ বিভাগ (Mymensingh Division)",
  "detailed area hierarchy",
);

const caption = buildTelegramReviewMessage(details, { maxLength: 1024 });
expect(caption.length <= 1024, true, "photo caption limit");
expectIncludes(caption, "Title: HSC পদার্থবিজ্ঞান ১ম পত্র", "review title");
expectIncludes(caption, "Price: ৳৩৫০ (Original: ৳৮৫০)", "review price");
expectIncludes(caption, "Area: কাচিঝুলি", "review detailed area");
expectIncludes(caption, "Category: HSC", "review category");
expectIncludes(caption, "Module: Used Books", "review module");
expectIncludes(caption, "Condition: Good", "review condition");
expectIncludes(caption, "Seller: রাফি", "admin seller");
expectIncludes(caption, "Photos: 3", "review photo count");
expectIncludes(caption, "Video: Yes", "review video presence");

const channel = buildTelegramChannelMessage(details, 1024);
expect(channel.length <= 1024, true, "channel caption limit");
expectIncludes(channel, "Area: কাচিঝুলি", "channel detailed area");
expectExcludes(channel, "Seller:", "channel seller label privacy");
expectExcludes(channel, "রাফি", "channel seller name privacy");

const decision = buildTelegramDecisionMessage(details, true, {
  maxLength: 1024,
});
expectIncludes(decision, "✅ Listing Accepted", "decision heading");
expect(decision.length <= 1024, true, "decision caption limit");

const keyboard = buildTelegramReviewKeyboard({
  listingId: details.id,
  viewUrl: "https://hatbodol.example/listing/listing-1",
  youtubeVideoId: details.youtubeVideoId,
}) as { inline_keyboard: { text: string; url?: string }[][] };
expect(keyboard.inline_keyboard[0][0].text, "✅ Accept", "accept button");
expect(keyboard.inline_keyboard[0][1].text, "❌ Deny", "deny button");
expect(
  keyboard.inline_keyboard[1].map((button) => button.text).join("|"),
  "👁 View Product|▶ Watch Video",
  "view and watch buttons",
);
expect(
  keyboard.inline_keyboard[1][1].url,
  "https://www.youtube.com/watch?v=abc123XYZ09",
  "watch video URL",
);

const noLinks = buildTelegramReviewKeyboard({
  listingId: details.id,
}) as { inline_keyboard: unknown[][] };
expect(noLinks.inline_keyboard.length, 1, "no empty link row");

const channelKeyboard = buildTelegramChannelKeyboard({
  youtubeVideoId: details.youtubeVideoId,
}) as { inline_keyboard: { text: string }[][] };
expect(
  channelKeyboard.inline_keyboard[0][0].text,
  "▶ Watch Video",
  "channel watch-only button",
);

console.log(`Telegram message smoke: ${checks} checks passed`);
console.log("\n--- Review caption example ---\n");
console.log(caption);
