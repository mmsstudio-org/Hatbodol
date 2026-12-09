# HatBodol Telegram Bot

Approve / decline listings from Telegram. When someone posts a listing
and it waits for review, the bot sends a message to a Telegram
channel/group with the title, price and area, plus **অনুমোদন করুন**
and **প্রত্যাখ্যান করুন** buttons. Tapping a button updates the
listing in the database, notifies the seller, writes an audit log
entry (`listing.telegram_approve` / `listing.telegram_decline`) and
edits the message to show the decision.

The bot does **not** exist yet. Nothing below is live until the
user creates it. The code is built so it works the moment the
token and IDs are pasted into Site Settings.

## 1. Create the bot

1. Open Telegram and talk to **@BotFather**.
2. Send `/newbot`, follow the prompts (name, username).
3. BotFather replies with the bot token, like
   `123456789:AAEhBOweik6ad9r_QXMENQjcrGbqCr6y`. Keep it secret.

## 2. Create the channel or group

1. Create a Telegram channel (or a group) for review notices.
2. Add the bot as an **admin** of the channel/group, so it can post.
3. Get the chat ID:
   - **Channel:** forward a message from the channel to
     **@userinfobot** or **@getmyid_bot**; the channel ID looks like
     `-1001234567890` (channels start with `-100`).
   - **Group:** add **@getmyid_bot** to the group; it replies with
     the group ID (a negative number like `-123456789`).
   - Or open `https://api.telegram.org/bot<token>/getUpdates` in a
     browser after sending a message in the group/channel, and read
     `chat.id` from the JSON.

## 3. Paste the settings

Admin > Site Settings > Technical (Super Admin only):

| Setting | Value |
| --- | --- |
| `telegram_bot_token` | The BotFather token (secret, stored encrypted) |
| `telegram_channel_id` | The channel ID (`-100…`), or leave empty and use the chat ID |
| `telegram_chat_id` | The group/private chat ID, if not using a channel |
| `telegram_webhook_secret` | Any long random string, e.g. from `openssl rand -hex 32` |

Save, then **Purge cache** in Site Settings so the new values take
effect immediately (settings are cached for 7 days otherwise).

## 4. Set the webhook

Tell Telegram where to send button taps. Replace `<domain>` with the
real domain and `<secret>` with the webhook secret from step 3:

```bash
curl -X POST "https://api.telegram.org/bot<token>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://<domain>/api/telegram/webhook",
    "secret_token": "<secret>"
  }'
```

Telegram answers `{"ok":true,"result":true,"description":"Webhook was set"}`.

The webhook also accepts the secret as a query parameter,
`https://<domain>/api/telegram/webhook?secret=<secret>`, but the
header form above is the recommended one. When
`telegram_webhook_secret` is empty the webhook accepts requests
without verification — set the secret before going live.

Check the webhook state any time:

```bash
curl "https://api.telegram.org/bot<token>/getWebhookInfo"
```

## 5. Test

0. **Quick check first:** in Admin > Site Settings > Telegram, press
   **টেস্ট মেসেজ পাঠান** (Send test message). A test message with
   the same Approve / Decline buttons lands in the channel/group.
   Tapping either button answers "টেস্ট বাটন কাজ করছে" and rewrites
   the message — it changes NO listing, notification or audit row.
   If the button is missing or the send fails, the token or the
   chat / channel ID is wrong.

1. Post a listing as a normal (not trusted) user, so it lands in
   REVIEW. Trusted users (2+ confirmed deals) go live at once and
   are never announced.
2. The bot posts the review message to the channel/group within
   seconds.
3. Tap **অনুমোদন করুন**: the listing becomes ACTIVE, the seller is
   notified in-app, the audit log gains a
   `listing.telegram_approve` entry, and the Telegram message is
   edited to say it was approved.
4. Tap **প্রত্যাখ্যান করুন** on another pending listing: it becomes
   REJECTED, the seller is notified, and the message is edited to
   say it was declined.
5. Tapping a button on a listing that was already decided answers
   "এই বিজ্ঞাপনের সিদ্ধান্ত আগেই নেওয়া হয়েছে" and changes nothing.

## What happens when Telegram is not set up

- No token: `notifyListingForReview` returns false and posting works
  exactly as before. No error is shown to the poster.
- Telegram unreachable or the token wrong: the same — the listing
  is saved, the notification is skipped, and the admin review queue
  in Admin > Review still works.
- Webhook not set: buttons do nothing until step 4 is done.

## Files

- `src/lib/telegram.ts` — Bot API calls, message text, config
- `src/app/api/telegram/webhook/route.ts` — callback handler
- `src/app/api/listings/route.ts` — fires the notification on REVIEW
- `src/lib/site-settings.ts` — `telegram_*` keys in
  `DEFAULT_TECHNICAL_SETTINGS`
