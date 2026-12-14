import test from "node:test";
import assert from "node:assert/strict";
import { validateTelegramSetting as v } from "@/lib/telegram-validation";

test("telegram bot token accepts the BotFather shape", () => {
  assert.equal(v("telegram_bot_token", "123456:AAF-abc_DEF1234567890xyz"), null);
});

test("telegram bot token rejects a non-token", () => {
  assert.ok(v("telegram_bot_token", "not-a-token"));
});

test("telegram chat id accepts number and @username", () => {
  assert.equal(v("telegram_chat_id", "-1001234567890"), null);
  assert.equal(v("telegram_channel_id", "@my_channel"), null);
});

test("telegram chat id rejects spaces", () => {
  assert.ok(v("telegram_chat_id", "hello world"));
});

test("webhook url must be https and end with the webhook path", () => {
  assert.equal(
    v("telegram_webhook_url", "https://hatbodol.com/api/telegram/webhook"),
    null,
  );
  assert.ok(v("telegram_webhook_url", "http://x/api/telegram/webhook"));
  assert.ok(v("telegram_webhook_url", "https://hatbodol.com/other"));
});

test("webhook secret allows A-Za-z0-9_- and rejects spaces", () => {
  assert.equal(v("telegram_webhook_secret", "abc_DEF-123"), null);
  assert.ok(v("telegram_webhook_secret", "has spaces"));
});

test("empty values are always allowed (clears / keeps)", () => {
  assert.equal(v("telegram_chat_id", ""), null);
  assert.equal(v("telegram_bot_token", null), null);
});
