import test from "node:test";
import assert from "node:assert/strict";
import { sniffImageFormat, RASTER_IMAGE_FORMATS } from "@/lib/image-optimise";

test("sniffs PNG", () => {
  const b = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(sniffImageFormat(b), "png");
});

test("sniffs JPEG", () => {
  const b = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(sniffImageFormat(b), "jpeg");
});

test("sniffs GIF", () => {
  assert.equal(sniffImageFormat(Buffer.from("GIF89a----------")), "gif");
});

test("sniffs WebP (RIFF....WEBP)", () => {
  const b = Buffer.alloc(12);
  b.write("RIFF", 0, "ascii");
  b.write("WEBP", 8, "ascii");
  assert.equal(sniffImageFormat(b), "webp");
});

test("rejects SVG markup", () => {
  assert.equal(sniffImageFormat(Buffer.from("<svg xmlns='...'>")), null);
});

test("rejects plain text and tiny buffers", () => {
  assert.equal(sniffImageFormat(Buffer.from("hello world!!!")), null);
  assert.equal(sniffImageFormat(Buffer.from([0xff, 0xd8])), null);
});

test("SVG is not in the raster allowlist", () => {
  assert.equal(RASTER_IMAGE_FORMATS.has("svg"), false);
  assert.equal(RASTER_IMAGE_FORMATS.has("webp"), true);
});
