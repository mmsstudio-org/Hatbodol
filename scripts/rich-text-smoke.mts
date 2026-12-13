// HatBodol — rich text shared rules smoke test.
// Pure functions only. Run: npx tsx scripts/rich-text-smoke.mts

import {
  imageStyle,
  imageStyleText,
  sanitizeHexColor,
  sanitizeImageAlign,
  sanitizeImageWidthPercent,
} from "@/lib/rich-text-shared";

let checks = 0;
function expect(actual: unknown, expected: unknown, label: string) {
  checks += 1;
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${label}: expected ${e}, got ${a}`);
}

// Hex colour sanitising: only #rgb / #rrggbb survive.
expect(sanitizeHexColor("#1F5A44"), "#1f5a44", "hex normalised");
expect(sanitizeHexColor("#abc"), "#aabbcc", "short hex expanded");
expect(sanitizeHexColor("red"), null, "named colour rejected");
expect(sanitizeHexColor("rgb(1,2,3)"), null, "rgb rejected");
expect(sanitizeHexColor("#12345"), null, "bad length rejected");
expect(sanitizeHexColor("url(javascript:x)"), null, "injection rejected");
expect(sanitizeHexColor(null), null, "null rejected");
expect(sanitizeHexColor(42), null, "number rejected");

// Image width presets and alignment.
expect(sanitizeImageWidthPercent(50), 50, "50 kept");
expect(sanitizeImageWidthPercent("75"), 75, "string width parsed");
expect(sanitizeImageWidthPercent(5), null, "too small rejected");
expect(sanitizeImageWidthPercent(150), null, "too big rejected");
expect(sanitizeImageAlign("center"), "center", "center kept");
expect(sanitizeImageAlign("justify"), null, "justify rejected");

expect(
  imageStyle(50, "center"),
  {
    display: "block",
    maxWidth: "100%",
    height: "auto",
    width: "50%",
    marginLeft: "auto",
    marginRight: "auto",
  },
  "centred half width style",
);
expect(
  imageStyle(null, "right").marginLeft,
  "auto",
  "right align pushes left margin",
);
expect(
  imageStyle(999, "evil"),
  { display: "block", maxWidth: "100%", height: "auto" },
  "crafted attrs fall back to plain image",
);
expect(
  imageStyleText(25, "left"),
  "display: block; max-width: 100%; height: auto; width: 25%; margin-left: 0; margin-right: auto",
  "css text matches style object",
);

console.log(`rich-text smoke: ${checks} checks passed`);
