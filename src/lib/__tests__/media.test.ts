import test from "node:test";
import assert from "node:assert/strict";
import { driveDirectUrl, youtubeVideoId } from "@/lib/media";

test("driveDirectUrl turns a share link into a thumbnail URL", () => {
  const out = driveDirectUrl("https://drive.google.com/file/d/ABC123/view?usp=sharing");
  assert.ok(out && out.includes("ABC123"));
  assert.ok(out && out.startsWith("https://drive.google.com/"));
});

test("driveDirectUrl returns null when there is no Drive id", () => {
  assert.equal(driveDirectUrl("https://example.com/photo.jpg"), null);
  assert.equal(driveDirectUrl(""), null);
});

test("youtubeVideoId parses watch and short links", () => {
  assert.equal(youtubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeVideoId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
});

test("youtubeVideoId returns null for junk", () => {
  assert.equal(youtubeVideoId("not a url"), null);
});
